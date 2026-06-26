import type { FastifyInstance } from 'fastify';

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function buildAutoSubmitHtml(gatewayUrl: string, fields: Record<string, string>): string {
  const inputs = Object.entries(fields)
    .map(([k, v]) => `<input type="hidden" name="${escapeHtml(k)}" value="${escapeHtml(v)}">`)
    .join('\n    ');

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Redirection vers le paiement CMI...</title>
  <style>body{font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;background:#0f0f0f;color:#fff}</style>
</head>
<body>
  <p>Redirection vers le paiement sécurisé CMI...</p>
  <form id="cmi-form" method="POST" action="${escapeHtml(gatewayUrl)}">
    ${inputs}
  </form>
  <script>document.getElementById('cmi-form').submit();</script>
</body>
</html>`;
}

export async function cmiRoutes(app: FastifyInstance) {
  // GET /cmi/pay/:orderId — auto-submit form to CMI gateway
  app.get('/pay/:orderId', async (request, reply) => {
    const { orderId } = request.params as { orderId: string };

    // Look up amount from DB — search both EventRegistration and Transaction
    let amountCentimes = 0;
    const reg = await app.prisma.eventRegistration.findFirst({
      where: { cmiOrderId: orderId },
      include: { event: { select: { price: true } } },
    });

    if (reg) {
      amountCentimes = reg.event.price;
    } else {
      const tx = await app.prisma.transaction.findFirst({
        where: { cmiOrderId: orderId },
      });
      if (tx) {
        amountCentimes = tx.amount;
      }
    }

    if (!reg && amountCentimes === 0) {
      // Check if it's a transaction-based order with 0 amount — still build form
      // If truly not found, return 404
      const txCheck = await app.prisma.transaction.findFirst({ where: { cmiOrderId: orderId } });
      if (!txCheck) {
        return reply.status(404).send({ error: 'Commande introuvable.' });
      }
    }

    const baseUrl = process.env.CMI_BASE_URL ?? 'http://localhost:3000';
    const fields = app.cmiService.buildFormFields({
      orderId,
      amountCentimes,
      okUrl: `${baseUrl}/cmi/ok`,
      failUrl: `${baseUrl}/cmi/fail`,
      callbackUrl: `${baseUrl}/cmi/callback`,
    });

    reply.header('Content-Type', 'text/html; charset=UTF-8');
    return reply.send(buildAutoSubmitHtml(app.cmiService.getGatewayUrl(), fields as unknown as Record<string, string>));
  });

  // POST /cmi/callback — CMI server-side callback
  app.post('/callback', async (request, reply) => {
    const body = request.body as Record<string, string>;

    if (!app.cmiService.verifyCallback(body)) {
      app.log.warn({ body }, 'CMI callback HMAC verification failed');
      return reply.status(400).send('APPROVED'); // CMI expects text response
    }

    const oid = body['oid'];
    const procReturnCode = body['ProcReturnCode'];

    if (procReturnCode === '00' && oid) {
      // Try EventRegistration first
      const reg = await app.prisma.eventRegistration.findFirst({
        where: { cmiOrderId: oid, status: 'PENDING_PAYMENT' },
        include: { event: true },
      });

      if (reg) {
        const willBeFull = reg.event.registeredCount + 1 >= reg.event.capacity;
        await app.prisma.$transaction([
          app.prisma.eventRegistration.update({
            where: { id: reg.id },
            data: { status: 'CONFIRMED' },
          }),
          app.prisma.event.update({
            where: { id: reg.eventId },
            data: {
              registeredCount: { increment: 1 },
              ...(willBeFull && { status: 'FULL' }),
            },
          }),
        ]);
      } else {
        // Try wallet Transaction — find it with its wallet to get userId
        const tx = await app.prisma.transaction.findFirst({
          where: { cmiOrderId: oid, type: 'PURCHASE' },
          include: { wallet: { select: { userId: true } } },
        });

        if (tx) {
          const { CREDIT_PACKAGES } = await import('../services/wallet.js');
          const pkg = CREDIT_PACKAGES.find(p => p.price === tx.amount);
          if (pkg) {
            await app.walletService.fulfillPurchase(tx.wallet.userId, pkg.id, oid);
            app.log.info({ oid, userId: tx.wallet.userId, pkg: pkg.id }, 'CMI wallet fulfilled');
          } else {
            app.log.warn({ oid, amount: tx.amount }, 'CMI wallet callback: no matching package');
          }
        }
      }
    }

    // CMI requires this exact response to mark the transaction as POST-AUTH
    reply.header('Content-Type', 'text/plain');
    return reply.send('ACTION=POSTAUTH');
  });

  // GET /cmi/ok — success redirect (user-facing)
  app.get('/ok', async (_request, reply) => {
    reply.header('Content-Type', 'text/html; charset=UTF-8');
    return reply.send(`<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><title>Paiement réussi</title>
<style>body{font-family:sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;margin:0;background:#0f0f0f;color:#fff}</style>
</head>
<body>
  <h1>✅ Paiement réussi</h1>
  <p>Votre paiement a été accepté. Vous pouvez retourner sur l'application.</p>
</body>
</html>`);
  });

  // GET /cmi/fail — failure redirect (user-facing)
  app.get('/fail', async (_request, reply) => {
    reply.header('Content-Type', 'text/html; charset=UTF-8');
    return reply.send(`<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><title>Paiement refusé</title>
<style>body{font-family:sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;margin:0;background:#0f0f0f;color:#fff}</style>
</head>
<body>
  <h1>❌ Paiement refusé</h1>
  <p>Votre paiement n'a pas pu être traité. Veuillez réessayer ou contacter le support.</p>
</body>
</html>`);
  });
}
