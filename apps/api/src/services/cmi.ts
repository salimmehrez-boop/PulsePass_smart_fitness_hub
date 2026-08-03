import crypto from 'crypto';

export interface CmiPaymentParams {
  orderId: string;
  amountCentimes: number;
  okUrl: string;
  failUrl: string;
  callbackUrl: string;
  lang?: string;
}

export interface CmiFormFields {
  clientid: string;
  storetype: string;
  trantype: string;
  amount: string;
  currency: string;
  oid: string;
  okUrl: string;
  failUrl: string;
  callbackUrl: string;
  lang: string;
  encoding: string;
  hashAlgorithm: string;
  rnd: string;
  hashparams: string;
  hash: string;
}

export function createCmiService(config: {
  merchantId: string;
  storeKey: string;
  baseUrl: string;
  gatewayUrl: string;
}) {
  function computeHash(fields: CmiFormFields): string {
    const params = [
      fields.clientid, fields.oid, fields.amount, fields.okUrl, fields.failUrl,
      fields.trantype, fields.storetype, fields.lang, fields.currency,
      fields.rnd, fields.callbackUrl,
    ];
    const message = [...params, config.storeKey].join('|');
    return crypto.createHmac('sha512', config.storeKey).update(message).digest('base64');
  }

  function buildFormFields(params: CmiPaymentParams): CmiFormFields {
    const rnd = crypto.randomUUID();
    const amount = (params.amountCentimes / 100).toFixed(2);
    const lang = params.lang ?? 'fr';

    const fields: CmiFormFields = {
      clientid: config.merchantId,
      storetype: '3d_pay_hosting',
      trantype: 'PreAuth',
      amount,
      currency: '504',
      oid: params.orderId,
      okUrl: params.okUrl,
      failUrl: params.failUrl,
      callbackUrl: params.callbackUrl,
      lang,
      encoding: 'UTF-8',
      hashAlgorithm: 'ver3',
      rnd,
      hashparams: 'clientid:oid:amount:okUrl:failUrl:trantype:storetype:lang:currency:rnd:callbackUrl',
      hash: '',
    };

    fields.hash = computeHash(fields);
    return fields;
  }

  function verifyCallback(body: Record<string, string>): boolean {
    const hashparamsval = body['hashparamsval'];
    const receivedHash = body['HASH'];
    if (!hashparamsval || !receivedHash) return false;

    const paramNames = hashparamsval.split(':');
    const values = paramNames.map(name => body[name] ?? '');
    const message = [...values, config.storeKey].join('|');
    const expected = crypto.createHmac('sha512', config.storeKey).update(message).digest();
    let received: Buffer;
    try {
      received = Buffer.from(receivedHash, 'base64');
    } catch {
      return false;
    }
    return expected.length === received.length && crypto.timingSafeEqual(expected, received);
  }

  function getPaymentUrl(orderId: string): string {
    return `${config.baseUrl}/cmi/pay/${orderId}`;
  }

  function getGatewayUrl(): string {
    return config.gatewayUrl;
  }

  return { buildFormFields, verifyCallback, getPaymentUrl, getGatewayUrl };
}

export type CmiService = ReturnType<typeof createCmiService>;
