import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart' as fmap;
import 'package:flutter_map_marker_cluster/flutter_map_marker_cluster.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart';
import 'package:go_router/go_router.dart';
import 'package:google_maps_flutter/google_maps_flutter.dart' as gmaps;
import 'package:latlong2/latlong.dart' as latlng;

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_card.dart';
import '../application/explore_providers.dart';

const _morocco = gmaps.CameraPosition(
  target: gmaps.LatLng(32.35, -6.45),
  zoom: 5.4,
);
const _mapsEnabled = bool.fromEnvironment('GOOGLE_MAPS_ENABLED');

class ExploreScreen extends ConsumerStatefulWidget {
  const ExploreScreen({super.key});

  @override
  ConsumerState<ExploreScreen> createState() => _ExploreScreenState();
}

class _ExploreScreenState extends ConsumerState<ExploreScreen> {
  final _search = TextEditingController();
  final _clusterManager = gmaps.ClusterManager(
    clusterManagerId: const gmaps.ClusterManagerId('pulsepass-facilities'),
  );
  gmaps.GoogleMapController? _googleMapController;
  final _openMapController = fmap.MapController();
  Position? _position;
  // The employee lands directly on the catalogue map. The list remains
  // available through the existing list/map switch.
  bool _showMap = true;
  bool _locating = false;
  String? _activity;
  double _maxPrice = 400;
  double _maxDistance = 50;

  @override
  void initState() {
    super.initState();
    _search.addListener(() => setState(() {}));
  }

  @override
  void dispose() {
    _search.dispose();
    _googleMapController?.dispose();
    _openMapController.dispose();
    super.dispose();
  }

  Future<void> _locateEmployee() async {
    if (_locating) return;
    setState(() => _locating = true);
    try {
      if (!await Geolocator.isLocationServiceEnabled()) {
        throw const FormatException('Activez la localisation du téléphone.');
      }
      var permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
      }
      if (permission == LocationPermission.denied ||
          permission == LocationPermission.deniedForever) {
        throw const FormatException(
          'Autorisez la localisation dans les réglages pour voir les salles proches.',
        );
      }
      final position = await Geolocator.getCurrentPosition();
      if (!mounted) return;
      setState(() => _position = position);
      await _googleMapController?.animateCamera(
        gmaps.CameraUpdate.newLatLngZoom(
          gmaps.LatLng(position.latitude, position.longitude),
          13,
        ),
      );
      _openMapController.move(
        latlng.LatLng(position.latitude, position.longitude),
        13,
      );
    } catch (error) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            error is FormatException
                ? error.message
                : 'Position actuelle indisponible.',
          ),
        ),
      );
    } finally {
      if (mounted) setState(() => _locating = false);
    }
  }

  double? _distanceKm(Map<String, dynamic> facility) {
    final position = _position;
    final lat = (facility['latitude'] as num?)?.toDouble();
    final lng = (facility['longitude'] as num?)?.toDouble();
    if (position == null || lat == null || lng == null) return null;
    return Geolocator.distanceBetween(
          position.latitude,
          position.longitude,
          lat,
          lng,
        ) /
        1000;
  }

  List<Map<String, dynamic>> _filter(List<Map<String, dynamic>> facilities) {
    final query = _search.text.trim().toLowerCase();
    final result = facilities.where((facility) {
      final name = (facility['name'] as String? ?? '').toLowerCase();
      final address = (facility['address'] as String? ?? '').toLowerCase();
      final activities = (facility['activities'] as List<dynamic>? ?? const [])
          .cast<String>();
      final price = (facility['minCredits'] as num?)?.toDouble();
      final distance = _distanceKm(facility);
      return (query.isEmpty ||
              name.contains(query) ||
              address.contains(query)) &&
          (_activity == null || activities.contains(_activity)) &&
          (price == null ? _maxPrice == 400 : price <= _maxPrice) &&
          (distance == null || distance <= _maxDistance);
    }).toList();
    result.sort((a, b) {
      final first = _distanceKm(a);
      final second = _distanceKm(b);
      if (first == null || second == null) return 0;
      return first.compareTo(second);
    });
    return result;
  }

  Future<void> _showFilters(List<Map<String, dynamic>> facilities) async {
    final activities =
        facilities
            .expand((item) => item['activities'] as List<dynamic>? ?? const [])
            .cast<String>()
            .toSet()
            .toList()
          ..sort();
    var activity = _activity;
    var price = _maxPrice;
    var distance = _maxDistance;
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (context) => StatefulBuilder(
        builder: (context, setSheetState) => SafeArea(
          child: Padding(
            padding: const EdgeInsets.all(KineticSpacing.lg),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'FILTRER LES SALLES',
                  style: AppTheme.textStyle(KineticTypographyVariant.title),
                ),
                const SizedBox(height: KineticSpacing.md),
                DropdownButtonFormField<String?>(
                  initialValue: activity,
                  decoration: const InputDecoration(labelText: 'Activité'),
                  items: [
                    const DropdownMenuItem<String?>(
                      value: null,
                      child: Text('Toutes les activités'),
                    ),
                    ...activities.map(
                      (value) => DropdownMenuItem<String?>(
                        value: value,
                        child: Text(value),
                      ),
                    ),
                  ],
                  onChanged: (value) => setSheetState(() => activity = value),
                ),
                const SizedBox(height: KineticSpacing.md),
                Text('Prix maximum : ${price.round()} crédits'),
                Slider(
                  value: price,
                  min: 25,
                  max: 400,
                  divisions: 15,
                  label: '${price.round()}',
                  onChanged: (value) => setSheetState(() => price = value),
                ),
                Text('Distance maximale : ${distance.round()} km'),
                Slider(
                  value: distance,
                  min: 2,
                  max: 50,
                  divisions: 24,
                  label: '${distance.round()} km',
                  onChanged: (value) => setSheetState(() => distance = value),
                ),
                const SizedBox(height: KineticSpacing.sm),
                SizedBox(
                  width: double.infinity,
                  child: FilledButton(
                    onPressed: () {
                      setState(() {
                        _activity = activity;
                        _maxPrice = price;
                        _maxDistance = distance;
                      });
                      Navigator.pop(context);
                    },
                    child: const Text('APPLIQUER'),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Set<gmaps.Marker> _markers(List<Map<String, dynamic>> facilities) {
    return facilities
        .where((facility) {
          final lat = facility['latitude'];
          final lng = facility['longitude'];
          return lat is num &&
              lng is num &&
              lat.isFinite &&
              lng.isFinite &&
              lat.abs() <= 90 &&
              lng.abs() <= 180;
        })
        .map((facility) {
          final lat = (facility['latitude'] as num).toDouble();
          final lng = (facility['longitude'] as num).toDouble();
          return gmaps.Marker(
            markerId: gmaps.MarkerId(facility['id'] as String),
            clusterManagerId: _clusterManager.clusterManagerId,
            position: gmaps.LatLng(lat, lng),
            infoWindow: gmaps.InfoWindow(
              title: facility['name'] as String,
              snippet: facility['minCredits'] == null
                  ? facility['address'] as String
                  : 'Dès ${facility['minCredits']} crédits',
              onTap: () => context.push('/facility/${facility['id']}'),
            ),
          );
        })
        .toSet();
  }

  Widget _facilityCard(Map<String, dynamic> facility) {
    final distance = _distanceKm(facility);
    return PPCard(
      onTap: () => context.push('/facility/${facility['id']}'),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  facility['name'] as String,
                  style: AppTheme.textStyle(KineticTypographyVariant.title),
                ),
                const SizedBox(height: 3),
                Text(
                  facility['address'] as String,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: AppTheme.textStyle(
                    KineticTypographyVariant.caption,
                    color: KineticColors.onSurfaceVariant,
                  ),
                ),
                const SizedBox(height: 6),
                Wrap(
                  spacing: 12,
                  children: [
                    if (facility['minCredits'] != null)
                      Text(
                        'Dès ${facility['minCredits']} crédits',
                        style: AppTheme.textStyle(
                          KineticTypographyVariant.label,
                          color: KineticColors.primary,
                        ),
                      ),
                    if (distance != null)
                      Text(
                        '${distance.toStringAsFixed(1)} km',
                        style: AppTheme.textStyle(
                          KineticTypographyVariant.label,
                          color: KineticColors.onSurfaceVariant,
                        ),
                      ),
                  ],
                ),
              ],
            ),
          ),
          const Icon(Icons.chevron_right),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final facilitiesAsync = ref.watch(facilitiesProvider);
    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: const PPAppHeader(title: 'EXPLORER'),
      body: facilitiesAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (_, _) =>
            const Center(child: Text('Impossible de charger les salles.')),
        data: (catalogue) {
          final facilities = _filter(catalogue.items);
          return Column(
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(
                  KineticSpacing.lg,
                  KineticSpacing.md,
                  KineticSpacing.lg,
                  KineticSpacing.sm,
                ),
                child: Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: _search,
                        decoration: const InputDecoration(
                          hintText: 'Salle ou quartier...',
                          prefixIcon: Icon(Icons.search),
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    IconButton.filledTonal(
                      tooltip: 'Filtres',
                      onPressed: () => _showFilters(catalogue.items),
                      icon: Badge(
                        isLabelVisible:
                            _activity != null ||
                            _maxPrice < 400 ||
                            _maxDistance < 50,
                        child: const Icon(Icons.tune),
                      ),
                    ),
                  ],
                ),
              ),
              Padding(
                padding: const EdgeInsets.symmetric(
                  horizontal: KineticSpacing.lg,
                  vertical: KineticSpacing.sm,
                ),
                child: Row(
                  children: [
                    SegmentedButton<bool>(
                      segments: const [
                        ButtonSegment(
                          value: false,
                          icon: Icon(Icons.view_list),
                          label: Text('Liste'),
                        ),
                        ButtonSegment(
                          value: true,
                          icon: Icon(Icons.map_outlined),
                          label: Text('Carte'),
                        ),
                      ],
                      selected: {_showMap},
                      onSelectionChanged: (selection) {
                        setState(() => _showMap = selection.first);
                        if (selection.first) _locateEmployee();
                      },
                    ),
                    const Spacer(),
                    Text(
                      '${facilities.length} salle${facilities.length > 1 ? 's' : ''}',
                      style: AppTheme.textStyle(
                        KineticTypographyVariant.caption,
                        color: KineticColors.onSurfaceVariant,
                      ),
                    ),
                  ],
                ),
              ),
              Expanded(
                child: _showMap
                    ? _MapCatalogue(
                        enabled: _mapsEnabled,
                        facilities: facilities,
                        clusterManager: _clusterManager,
                        markers: _markers(facilities),
                        hasPosition: _position != null,
                        locating: _locating,
                        onLocate: _locateEmployee,
                        openMapController: _openMapController,
                        position: _position,
                        onMapCreated: (controller) =>
                            _googleMapController = controller,
                      )
                    : RefreshIndicator(
                        onRefresh: () => ref.refresh(facilitiesProvider.future),
                        child: facilities.isEmpty
                            ? ListView(
                                children: const [
                                  SizedBox(height: 180),
                                  Center(
                                    child: Text(
                                      'Aucune salle ne correspond aux filtres.',
                                    ),
                                  ),
                                ],
                              )
                            : ListView.separated(
                                padding: const EdgeInsets.fromLTRB(
                                  KineticSpacing.lg,
                                  0,
                                  KineticSpacing.lg,
                                  KineticSpacing.lg,
                                ),
                                itemCount: facilities.length,
                                separatorBuilder: (_, _) =>
                                    const SizedBox(height: KineticSpacing.sm),
                                itemBuilder: (_, index) =>
                                    _facilityCard(facilities[index]),
                              ),
                      ),
              ),
            ],
          );
        },
      ),
    );
  }
}

class _MapCatalogue extends StatelessWidget {
  const _MapCatalogue({
    required this.enabled,
    required this.facilities,
    required this.clusterManager,
    required this.markers,
    required this.hasPosition,
    required this.locating,
    required this.onLocate,
    required this.openMapController,
    required this.position,
    required this.onMapCreated,
  });

  final bool enabled;
  final List<Map<String, dynamic>> facilities;
  final gmaps.ClusterManager clusterManager;
  final Set<gmaps.Marker> markers;
  final bool hasPosition;
  final bool locating;
  final VoidCallback onLocate;
  final fmap.MapController openMapController;
  final Position? position;
  final ValueChanged<gmaps.GoogleMapController> onMapCreated;

  @override
  Widget build(BuildContext context) {
    if (!enabled) {
      return _OpenStreetMapCatalogue(
        facilities: facilities,
        controller: openMapController,
        position: position,
        locating: locating,
        onLocate: onLocate,
      );
    }
    final validMarkers = markers.where((marker) {
      return marker.position.latitude.abs() <= 90 &&
          marker.position.longitude.abs() <= 180 &&
          marker.position.latitude.isFinite &&
          marker.position.longitude.isFinite;
    }).toSet();
    return Stack(
      children: [
        gmaps.GoogleMap(
          initialCameraPosition: _morocco,
          onMapCreated: onMapCreated,
          clusterManagers: {clusterManager},
          markers: validMarkers,
          myLocationEnabled: hasPosition,
          myLocationButtonEnabled: false,
          mapToolbarEnabled: false,
          compassEnabled: true,
          minMaxZoomPreference: const gmaps.MinMaxZoomPreference(4.5, 19),
        ),
        Positioned(
          right: 16,
          bottom: 24,
          child: FloatingActionButton.small(
            heroTag: 'employee-location',
            onPressed: locating ? null : onLocate,
            child: locating
                ? const Padding(
                    padding: EdgeInsets.all(10),
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : const Icon(Icons.my_location),
          ),
        ),
      ],
    );
  }
}

class _OpenStreetMapCatalogue extends StatelessWidget {
  const _OpenStreetMapCatalogue({
    required this.facilities,
    required this.controller,
    required this.position,
    required this.locating,
    required this.onLocate,
  });

  final List<Map<String, dynamic>> facilities;
  final fmap.MapController controller;
  final Position? position;
  final bool locating;
  final VoidCallback onLocate;

  List<fmap.Marker> _markers(BuildContext context) {
    final result = facilities
        .where((facility) {
          final lat = facility['latitude'];
          final lng = facility['longitude'];
          return lat is num &&
              lng is num &&
              lat.isFinite &&
              lng.isFinite &&
              lat.abs() <= 90 &&
              lng.abs() <= 180;
        })
        .map((facility) {
          return fmap.Marker(
            point: latlng.LatLng(
              (facility['latitude'] as num).toDouble(),
              (facility['longitude'] as num).toDouble(),
            ),
            width: 46,
            height: 46,
            child: Semantics(
              button: true,
              label: facility['name'] as String,
              child: GestureDetector(
                onTap: () => context.push('/facility/${facility['id']}'),
                child: Container(
                  decoration: BoxDecoration(
                    color: KineticColors.primary,
                    shape: BoxShape.circle,
                    border: Border.all(
                      color: KineticColors.onSurface,
                      width: 2,
                    ),
                    boxShadow: const [
                      BoxShadow(
                        color: Color(0x55000000),
                        blurRadius: 8,
                        offset: Offset(0, 3),
                      ),
                    ],
                  ),
                  child: const Icon(
                    Icons.fitness_center,
                    color: KineticColors.onPrimary,
                    size: 21,
                  ),
                ),
              ),
            ),
          );
        })
        .toList();
    final current = position;
    if (current != null) {
      result.add(
        fmap.Marker(
          point: latlng.LatLng(current.latitude, current.longitude),
          width: 28,
          height: 28,
          child: Container(
            decoration: BoxDecoration(
              color: const Color(0xFF2276F3),
              shape: BoxShape.circle,
              border: Border.all(color: Colors.white, width: 3),
              boxShadow: const [
                BoxShadow(color: Color(0x55000000), blurRadius: 7),
              ],
            ),
          ),
        ),
      );
    }
    return result;
  }

  @override
  Widget build(BuildContext context) {
    final markers = _markers(context);
    return Stack(
      children: [
        fmap.FlutterMap(
          mapController: controller,
          options: const fmap.MapOptions(
            initialCenter: latlng.LatLng(32.35, -6.45),
            initialZoom: 5.4,
            minZoom: 4.5,
            maxZoom: 19,
          ),
          children: [
            fmap.TileLayer(
              urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
              userAgentPackageName: 'app.pulsepass.beta',
            ),
            MarkerClusterLayerWidget(
              options: MarkerClusterLayerOptions(
                maxClusterRadius: 55,
                size: const Size(48, 48),
                markers: markers,
                builder: (context, clusteredMarkers) => Container(
                  decoration: BoxDecoration(
                    color: KineticColors.primary,
                    shape: BoxShape.circle,
                    border: Border.all(
                      color: KineticColors.onSurface,
                      width: 2,
                    ),
                  ),
                  alignment: Alignment.center,
                  child: Text(
                    '${clusteredMarkers.length}',
                    style: const TextStyle(
                      color: KineticColors.onPrimary,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
              ),
            ),
            const fmap.RichAttributionWidget(
              attributions: [
                fmap.TextSourceAttribution('© OpenStreetMap contributors'),
              ],
            ),
          ],
        ),
        Positioned(
          left: 16,
          top: 12,
          child: DecoratedBox(
            decoration: BoxDecoration(
              color: KineticColors.surface.withValues(alpha: 0.9),
              borderRadius: BorderRadius.circular(KineticRadius.full),
            ),
            child: const Padding(
              padding: EdgeInsets.symmetric(horizontal: 12, vertical: 7),
              child: Text(
                'CARTE PROTOTYPE',
                style: TextStyle(
                  color: KineticColors.onSurface,
                  fontSize: 10,
                  fontWeight: FontWeight.w700,
                  letterSpacing: 0.8,
                ),
              ),
            ),
          ),
        ),
        Positioned(
          right: 16,
          bottom: 24,
          child: FloatingActionButton.small(
            heroTag: 'employee-location-osm',
            onPressed: locating ? null : onLocate,
            child: locating
                ? const Padding(
                    padding: EdgeInsets.all(10),
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : const Icon(Icons.my_location),
          ),
        ),
      ],
    );
  }
}
