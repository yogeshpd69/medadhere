import 'package:flutter/material.dart';
import '../../locale/app_locale.dart';
import '../../services/cardex_service.dart';
import '../../services/auth_service.dart';

class PatientCardexScreen extends StatefulWidget {
  final String patientId;        // Firebase UID — used for API calls
  final String? patientDisplayId; // Human-readable ID — shown in the header
  final String patientName;
  final String location;

  const PatientCardexScreen({
    super.key,
    required this.patientId,
    this.patientDisplayId,
    required this.patientName,
    required this.location,
  });

  @override
  State<PatientCardexScreen> createState() => _PatientCardexScreenState();
}

class _PatientCardexScreenState extends State<PatientCardexScreen> {
  bool _loading = true;
  String _role = 'nurse';
  Map<String, dynamic>? _cardexData;
  bool _showHistory = false;

  @override
  void initState() {
    super.initState();
    _initRoleAndFetch();
  }

  Future<void> _initRoleAndFetch() async {
    final role = await AuthService.getRole();
    if (mounted) setState(() => _role = role ?? 'nurse');
    await _fetchCardex();
  }

  Future<void> _fetchCardex() async {
    setState(() => _loading = true);
    final res = await CardexService.getPatientCardex(widget.patientId);
    if (!mounted) return;
    setState(() {
      if (res['success']) {
        _cardexData = res['data'];
      }
      _loading = false;
    });
  }

  void _showAddMedicationSheet() {
    final diagnosisCtrl = TextEditingController(text: _cardexData?['diagnosis'] ?? '');
    final dietCtrl = TextEditingController(text: _cardexData?['diet'] ?? '');
    final adviceCtrl = TextEditingController(text: _cardexData?['specialAdvice'] ?? '');
    
    List<Map<String, String>> medOrders = [
      {'name': '', 'dose': '', 'route': 'PO', 'freq': 'OD', 'duration': '7'}
    ];
    
    final routes = ['PO', 'IV', 'IM', 'SC', 'PR', 'SL', 'Topical', 'Inhalation'];
    final frequencies = ['OD', 'BD', 'TID', 'QID', 'HS', 'SOS', 'PRN'];

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => StatefulBuilder(
        builder: (context, setSheetState) => DraggableScrollableSheet(
          initialChildSize: 0.85,
          minChildSize: 0.5,
          maxChildSize: 0.95,
          builder: (_, controller) => Container(
            decoration: const BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.vertical(top: Radius.circular(32)),
            ),
            padding: const EdgeInsets.symmetric(horizontal: 24),
            child: ListView(
              controller: controller,
              children: [
                const SizedBox(height: 12),
                Center(child: Container(width: 40, height: 4, decoration: BoxDecoration(color: Colors.grey.shade300, borderRadius: BorderRadius.circular(2)))),
                const SizedBox(height: 20),
                Text("ORDER RECORD SHEET", style: TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: Colors.blueGrey.shade300, letterSpacing: 2)),
                const SizedBox(height: 4),
                const Text("Order Record Sheet", style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                const Divider(height: 32),
                
                _orderField("DIAGNOSIS / CLINICAL CONDITION", diagnosisCtrl),
                const SizedBox(height: 16),
                Row(
                  children: [
                    Expanded(child: _orderField("DIET", dietCtrl)),
                    const SizedBox(width: 16),
                    Expanded(child: _orderField("SPECIAL ADVICE", adviceCtrl)),
                  ],
                ),
                
                const SizedBox(height: 32),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Text("MEDICATION ORDERS", style: TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: Colors.teal, letterSpacing: 1)),
                    TextButton.icon(
                      onPressed: () => setSheetState(() => medOrders.add({'name': '', 'dose': '', 'route': 'PO', 'freq': 'OD', 'duration': '7'})), 
                      icon: const Icon(Icons.add_circle_outline, size: 18), 
                      label: const Text("Add More", style: TextStyle(fontWeight: FontWeight.bold))
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                ...medOrders.asMap().entries.map((entry) {
                  int idx = entry.key;
                  var med = entry.value;
                  return Container(
                    margin: const EdgeInsets.only(bottom: 16),
                    padding: const EdgeInsets.all(20),
                    decoration: BoxDecoration(
                      color: Colors.white, 
                      borderRadius: BorderRadius.circular(20), 
                      border: Border.all(color: Colors.grey.shade200),
                      boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.03), blurRadius: 10, offset: const Offset(0, 4))]
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Container(
                              padding: const EdgeInsets.all(8),
                              decoration: BoxDecoration(color: Colors.teal.shade50, borderRadius: BorderRadius.circular(8)),
                              child: Text("#${idx + 1}", style: TextStyle(color: Colors.teal.shade700, fontWeight: FontWeight.bold, fontSize: 12)),
                            ),
                            const SizedBox(width: 12),
                            Expanded(child: _medField("Medicine Name", (v) => med['name'] = v)),
                            if (idx > 0) IconButton(onPressed: () => setSheetState(() => medOrders.removeAt(idx)), icon: const Icon(Icons.remove_circle_outline, color: Colors.red, size: 20)),
                          ],
                        ),
                        const SizedBox(height: 16),
                        Row(
                          children: [
                            Expanded(child: _medField("Dosage (e.g. 500mg)", (v) => med['dose'] = v)),
                            const SizedBox(width: 8),
                            Expanded(child: _medDropdown("Route", med['route']!, routes, (v) => setSheetState(() => med['route'] = v!))),
                            const SizedBox(width: 8),
                            Expanded(child: _medDropdown("Freq", med['freq']!, frequencies, (v) => setSheetState(() => med['freq'] = v!))),
                            const SizedBox(width: 8),
                            Expanded(child: _medField("Days", (v) => med['duration'] = v, initialValue: med['duration'])),
                          ],
                        ),
                      ],
                    ),
                  );
                }),
                
                const SizedBox(height: 24),
                SizedBox(
                  width: double.infinity,
                  height: 60,
                  child: ElevatedButton(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: Colors.teal.shade800,
                      foregroundColor: Colors.white,
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
                      elevation: 4,
                      shadowColor: Colors.teal.withOpacity(0.4),
                    ),
                    onPressed: () async {
                      if (medOrders.any((m) => m['name']!.isEmpty)) {
                        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text("Please fill all medication names")));
                        return;
                      }
                      
                      Navigator.pop(ctx);
                      setState(() => _loading = true);
                      
                      final res = await CardexService.addMedicationOrder(
                        patientId: widget.patientId,
                        diagnosis: diagnosisCtrl.text,
                        diet: dietCtrl.text,
                        specialAdvice: adviceCtrl.text,
                        medications: medOrders.map((m) => {
                          'name': m['name'],
                          'dosage': m['dose'],
                          'route': m['route'],
                          'instructions': m['freq'],
                          'durationDays': int.tryParse(m['duration'] ?? '7') ?? 7,
                        }).toList(),
                      );
                      
                      if (res['success']) {
                        await _fetchCardex();
                        if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text("Cardex Fully Updated")));
                      } else {
                        if (mounted) {
                          setState(() => _loading = false);
                          ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(res['message'] ?? 'Error')));
                        }
                      }
                    },
                    child: const Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(Icons.verified_user_outlined),
                        SizedBox(width: 12),
                        Text("SIGN & AUTHENTICATE", style: TextStyle(fontWeight: FontWeight.w800, fontSize: 16, letterSpacing: 1.2)),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 40),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _medDropdown(String label, String value, List<String> items, Function(String?) onChanged) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: Colors.grey.shade500)),
        DropdownButtonFormField<String>(
          value: value,
          items: items.map((i) => DropdownMenuItem(value: i, child: Text(i, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.bold)))).toList(),
          onChanged: onChanged,
          decoration: const InputDecoration(isDense: true, contentPadding: EdgeInsets.symmetric(vertical: 10)),
        ),
      ],
    );
  }

  Widget _orderField(String label, TextEditingController ctrl) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: TextStyle(fontSize: 10, fontWeight: FontWeight.w900, color: Colors.blueGrey.shade300)),
        TextField(
          controller: ctrl,
          decoration: InputDecoration(
            isDense: true, 
            contentPadding: const EdgeInsets.symmetric(vertical: 12),
            enabledBorder: UnderlineInputBorder(borderSide: BorderSide(color: Colors.grey.shade200)),
            focusedBorder: const UnderlineInputBorder(borderSide: BorderSide(color: Colors.teal)),
          ),
          style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w500),
        ),
      ],
    );
  }

  Widget _medField(String label, Function(String) onChange, {String? initialValue}) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: Colors.grey.shade500)),
        TextField(
          onChanged: onChange,
          controller: initialValue != null ? TextEditingController(text: initialValue) : null,
          decoration: const InputDecoration(isDense: true, contentPadding: EdgeInsets.symmetric(vertical: 12)),
          style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
        ),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final t = LocaleProvider.of(context).t;
    final primaryColor = _role == 'doctor' ? Colors.teal : Colors.indigo;

    return Scaffold(
      backgroundColor: Colors.grey.shade100,
      appBar: AppBar(
        title: const Text("PATIENT CARDEX", style: TextStyle(fontWeight: FontWeight.w900, letterSpacing: 1)),
        backgroundColor: Colors.white,
        foregroundColor: primaryColor,
        elevation: 0.5,
        actions: [
          IconButton(onPressed: _fetchCardex, icon: const Icon(Icons.refresh)),
        ],
      ),
      body: _loading 
        ? const Center(child: CircularProgressIndicator())
        : ListView(
            padding: const EdgeInsets.all(16),
            children: [
              _buildBirHeader(),
              const SizedBox(height: 16),
              _buildClinicalSummary(),
              const SizedBox(height: 16),
              _buildMedicationTable(primaryColor),
              const SizedBox(height: 16),
              _buildNurseChartingSheet(primaryColor),
              const SizedBox(height: 100),
            ],
          ),
      floatingActionButton: _role == 'doctor' ? FloatingActionButton.extended(
        onPressed: _showAddMedicationSheet,
        backgroundColor: Colors.teal.shade800,
        icon: const Icon(Icons.edit_note, color: Colors.white),
        label: const Text("Update Orders", style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
      ) : null,
    );
  }

  Widget _buildBirHeader() {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: Colors.grey.shade300)),
      child: Column(
        children: [
          Row(
            children: [
              const Icon(Icons.local_hospital, color: Colors.red, size: 20),
              const SizedBox(width: 8),
              const Text("MEDICAL CARDEX", style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: Colors.blueGrey)),
            ],
          ),
          const Divider(height: 24),
          Row(
            children: [
              _headerInfo("Patient Name", widget.patientName, flex: 2),
              _headerInfo("Inpatient No.",
                _cardexData?['humanReadableId'] ?? widget.patientDisplayId ?? widget.patientId),
            ],
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              _headerInfo("Ward / Location", widget.location),
              _headerInfo("Bed No.", "—"),
              _headerInfo("Age / Sex", "—"),
            ],
          ),
        ],
      ),
    );
  }

  Widget _headerInfo(String label, String value, {int flex = 1}) {
    return Expanded(
      flex: flex,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(label, style: const TextStyle(fontSize: 10, color: Colors.grey, fontWeight: FontWeight.bold)),
          Text(value, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.bold)),
        ],
      ),
    );
  }

  Widget _buildClinicalSummary() {
    final diagnosis = _cardexData?['diagnosis'] ?? 'Not Specified';
    final diet = _cardexData?['diet'] ?? 'DAT (Diet as Tolerated)';
    final advice = _cardexData?['specialAdvice'] ?? 'No special advice recorded.';

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(color: Colors.orange.shade50.withOpacity(0.3), borderRadius: BorderRadius.circular(16), border: Border.all(color: Colors.orange.shade100)),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text("DIAGNOSIS & SPECIAL INSTRUCTIONS", style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: Colors.orange)),
          const SizedBox(height: 4),
          Text(diagnosis, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600)),
          const SizedBox(height: 12),
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(child: _sumItem("Diet", diet)),
              Expanded(child: _sumItem("Advice", advice)),
            ],
          ),
        ],
      ),
    );
  }

  Widget _sumItem(String label, String val) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: const TextStyle(fontSize: 9, color: Colors.blueGrey, fontWeight: FontWeight.bold)),
        Text(val, style: const TextStyle(fontSize: 12)),
      ],
    );
  }

  String _formatDoseTime(String? iso) {
    if (iso == null) return 'Unknown Time';
    try {
      final dt = DateTime.parse(iso).toLocal();
      return "${dt.year}-${dt.month.toString().padLeft(2, '0')}-${dt.day.toString().padLeft(2, '0')} ${dt.hour == 0 ? 12 : (dt.hour > 12 ? dt.hour - 12 : dt.hour).toString().padLeft(2, '0')}:${dt.minute.toString().padLeft(2, '0')} ${dt.hour >= 12 ? 'PM' : 'AM'}";
    } catch (_) {
      return iso;
    }
  }

  Widget _buildMedicationTable(Color primaryColor) {
    final now = DateTime.now();

    // Group doses by medicine name
    final Map<String, Map<String, dynamic>> grouped = {};
    final schedules = _cardexData?['schedules'] as List? ?? [];
    for (var s in schedules) {
      final list = s['doses'] as List? ?? [];
      for (var d in list) {
        final name = d['medicineName'] ?? 'Unknown';
        if (!grouped.containsKey(name)) {
          grouped[name] = {'id': s['id'], ...d, 'allDoses': []};
        }
        grouped[name]!['allDoses'].add({'id': s['id'], ...d});
      }
    }

    // Split active vs expired based on whether the last scheduled dose is in the past
    final activeMeds = <Map<String, dynamic>>[];
    final expiredMeds = <Map<String, dynamic>>[];
    for (final med in grouped.values) {
      final allDoses = med['allDoses'] as List;
      DateTime lastDose = DateTime(2000);
      for (final d in allDoses) {
        final dt = DateTime.tryParse(d['scheduledAt'] ?? '');
        if (dt != null && dt.isAfter(lastDose)) lastDose = dt;
      }
      (lastDose.isBefore(now) ? expiredMeds : activeMeds).add(med);
    }

    Widget medTile(Map<String, dynamic> d, {bool greyed = false}) {
      final textColor = greyed ? Colors.grey.shade400 : Colors.black87;
      final accentColor = greyed ? Colors.grey.shade400 : Colors.teal;
      return Theme(
        data: Theme.of(context).copyWith(dividerColor: Colors.transparent),
        child: ExpansionTile(
          tilePadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
          title: Row(
            children: [
              Expanded(flex: 2, child: Text("${d['medicineName']}\n${d['dosage']}", style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: textColor))),
              Expanded(flex: 1, child: Text("${d['route'] ?? 'PO'}\n${d['durationDays'] ?? 7} Days", style: TextStyle(fontSize: 12, color: textColor))),
              Expanded(flex: 1, child: Text(d['instructions'] ?? 'OD', style: TextStyle(fontSize: 12, color: accentColor, fontWeight: FontWeight.bold))),
            ],
          ),
          children: [
            Container(
              color: Colors.grey.shade50,
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Padding(
                    padding: EdgeInsets.only(bottom: 8),
                    child: Text("Individual Doses:", style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Colors.blueGrey)),
                  ),
                  ...(d['allDoses'] as List).map((dose) => Padding(
                    padding: const EdgeInsets.symmetric(vertical: 4),
                    child: Row(
                      children: [
                        const Icon(Icons.access_time, size: 14, color: Colors.grey),
                        const SizedBox(width: 8),
                        Text(_formatDoseTime(dose['scheduledAt']), style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Colors.grey.shade800)),
                        const SizedBox(width: 8),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                          decoration: BoxDecoration(
                            color: dose['status'] == 'taken' ? Colors.green.shade50 : Colors.blue.shade50,
                            borderRadius: BorderRadius.circular(4),
                          ),
                          child: Text(dose['status'] ?? 'pending', style: TextStyle(fontSize: 10, color: dose['status'] == 'taken' ? Colors.green : Colors.blue)),
                        ),
                        const Spacer(),
                        if (_role == 'doctor')
                          IconButton(
                            icon: const Icon(Icons.delete_outline, color: Colors.red, size: 18),
                            onPressed: () => _deleteDose(dose),
                            constraints: const BoxConstraints(),
                            padding: EdgeInsets.zero,
                          ),
                      ],
                    ),
                  )).toList(),
                ],
              ),
            )
          ],
        ),
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Padding(
          padding: EdgeInsets.only(left: 4, bottom: 8),
          child: Text("ACTIVE MEDICATION ORDERS", style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Colors.blueGrey)),
        ),
        Container(
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: Colors.grey.shade200),
          ),
          child: ClipRRect(
            borderRadius: BorderRadius.circular(16),
            child: Column(
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                  decoration: BoxDecoration(
                    color: primaryColor.withOpacity(0.05),
                    border: Border(bottom: BorderSide(color: Colors.grey.shade100)),
                  ),
                  child: Row(
                    children: [
                      const Expanded(flex: 2, child: Text("DRUG & DOSE", style: TextStyle(fontWeight: FontWeight.bold, fontSize: 10))),
                      const Expanded(flex: 1, child: Text("ROUTE & DUR.", style: TextStyle(fontWeight: FontWeight.bold, fontSize: 10))),
                      Expanded(
                        flex: 1,
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: const [
                            Text("FREQ", style: TextStyle(fontWeight: FontWeight.bold, fontSize: 10)),
                            SizedBox(width: 24),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
                if (activeMeds.isEmpty)
                  const Padding(padding: EdgeInsets.all(16), child: Center(child: Text("No active medications.", style: TextStyle(color: Colors.grey))))
                else
                  ...activeMeds.map((d) => medTile(d)),
              ],
            ),
          ),
        ),

        // ── Medication History toggle ──────────────────────────────
        if (expiredMeds.isNotEmpty) ...
        [
          const SizedBox(height: 12),
          TextButton.icon(
            onPressed: () => setState(() => _showHistory = !_showHistory),
            icon: Icon(_showHistory ? Icons.expand_less : Icons.history, color: Colors.blueGrey.shade400),
            label: Text(
              'Medication History (${expiredMeds.length})',
              style: TextStyle(color: Colors.blueGrey.shade500, fontWeight: FontWeight.w600),
            ),
          ),
          if (_showHistory)
            Container(
              decoration: BoxDecoration(
                color: Colors.grey.shade50,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: Colors.grey.shade200, style: BorderStyle.solid),
              ),
              child: ClipRRect(
                borderRadius: BorderRadius.circular(16),
                child: Column(
                  children: [
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                      child: Row(
                        children: [
                          Icon(Icons.history, size: 14, color: Colors.grey.shade400),
                          const SizedBox(width: 6),
                          Text("PAST / COMPLETED MEDICATIONS",
                              style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: Colors.grey.shade400)),
                        ],
                      ),
                    ),
                    ...expiredMeds.map((d) => medTile(d, greyed: true)),
                  ],
                ),
              ),
            ),
        ],
      ],
    );
  }

  Widget _buildNurseChartingSheet(Color primaryColor) {
    if (_role != 'nurse') return const SizedBox.shrink();

    final today = DateTime.now().toIso8601String().split('T')[0];
    
    final List<Map<String, dynamic>> pendingDoses = [];
    final schedules = _cardexData?['schedules'] as List? ?? [];
    for (var s in schedules) {
      final list = s['doses'] as List? ?? [];
      for (var d in list) {
        if (d['status'] == 'pending' && d['scheduledAt'] != null && d['scheduledAt'].startsWith(today)) {
          pendingDoses.add({'scheduleId': s['id'], ...d});
        }
      }
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Padding(
          padding: EdgeInsets.only(left: 4, bottom: 8, top: 8),
          child: Text("NURSE'S CHARTING SHEET", style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Colors.blueGrey)),
        ),
        if (pendingDoses.isEmpty)
          const Center(child: Padding(padding: EdgeInsets.all(24), child: Text("No doses pending charting.", style: TextStyle(color: Colors.grey, fontStyle: FontStyle.italic))))
        else
          ...pendingDoses.map((d) => Container(
            margin: const EdgeInsets.only(bottom: 12),
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: primaryColor.withOpacity(0.2))),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(d['medicineName'], style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
                      const SizedBox(height: 2),
                      Text("${d['dosage']} • ${d['route']} • For ${d['durationDays'] ?? 7} Days", style: TextStyle(fontSize: 12, color: Colors.grey.shade600)),
                    ],
                  ),
                ),
                ElevatedButton(
                  style: ElevatedButton.styleFrom(backgroundColor: primaryColor, foregroundColor: Colors.white, shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)), padding: const EdgeInsets.symmetric(horizontal: 20)),
                  onPressed: () => _confirmDose(d),
                  child: const Text("SIGN"),
                ),
              ],
            ),
          )),
      ],
    );
  }

  void _confirmDose(Map<String, dynamic> dose) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text("Confirm Administration"),
        content: Text("Have you administered ${dose['medicineName']} to ${widget.patientName}?"),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text("No")),
          ElevatedButton(onPressed: () => Navigator.pop(ctx, true), child: const Text("Yes, I Sign")),
        ],
      ),
    );

    if (ok == true) {
      setState(() => _loading = true);
      final res = await CardexService.logDose(
        patientId: widget.patientId,
        scheduleId: dose['scheduleId'],
        doseId: dose['doseId'],
        status: 'taken',
      );
      if (res['success']) {
        await _fetchCardex();
      } else {
        setState(() => _loading = false);
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(res['message'] ?? 'Error')));
      }
    }
  }

  void _deleteDose(Map<String, dynamic> dose) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text("Delete Medication"),
        content: Text("Are you sure you want to remove ${dose['medicineName']} from this cardex?"),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text("Cancel")),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: Colors.red),
            onPressed: () => Navigator.pop(ctx, true), 
            child: const Text("Delete", style: TextStyle(color: Colors.white))
          ),
        ],
      ),
    );

    if (ok == true) {
      setState(() => _loading = true);
      final res = await CardexService.deleteMedicationDose(dose['id'], dose['doseId']);
      if (res['success']) {
        await _fetchCardex();
      } else {
        setState(() => _loading = false);
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(res['message'] ?? 'Error deleting medication')));
      }
    }
  }
}
