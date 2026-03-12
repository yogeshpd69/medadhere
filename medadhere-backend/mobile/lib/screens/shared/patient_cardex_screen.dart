import 'package:flutter/material.dart';
import '../../main.dart';
import '../../services/cardex_service.dart';

class PatientCardexScreen extends StatefulWidget {
  final String patientId;
  final String patientName;
  final String location;

  const PatientCardexScreen({
    super.key, 
    required this.patientId, 
    required this.patientName,
    required this.location,
  });

  @override
  State<PatientCardexScreen> createState() => _PatientCardexScreenState();
}

class _PatientCardexScreenState extends State<PatientCardexScreen> {
  bool _loading = true;
  Map<String, dynamic>? _cardexData;

  @override
  void initState() {
    super.initState();
    _fetchCardex();
  }

  Future<void> _fetchCardex() async {
    final res = await CardexService.getPatientCardex(widget.patientId);
    if (!mounted) return;
    setState(() {
      if (res['success']) {
        _cardexData = res['data'];
      }
      _loading = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    final t = LocaleProvider.of(context).t;
    final color = Colors.indigo;

    return Scaffold(
      appBar: AppBar(
        title: Text("${t('nurse.medication')} Cardex", style: const TextStyle(fontWeight: FontWeight.bold)),
        backgroundColor: color,
        foregroundColor: Colors.white,
      ),
      body: _loading 
        ? const Center(child: CircularProgressIndicator())
        : ListView(
            padding: const EdgeInsets.all(16),
            children: [
              _buildHeader(color),
              const SizedBox(height: 20),
              _buildClinicalInfo(t),
              const SizedBox(height: 20),
              _buildMedicationTable(t, color),
              const SizedBox(height: 20),
              _buildHistorySection(t, color),
            ],
          ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () {
          // Future: Logic to add new medication (Doctor only) or log dose (Nurse)
          ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text("Action not yet implemented")));
        },
        backgroundColor: color,
        icon: const Icon(Icons.add_task_rounded, color: Colors.white),
        label: const Text("New Entry", style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
      ),
    );
  }

  Widget _buildHeader(Color color) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: color.withOpacity(0.05),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: color.withOpacity(0.1)),
      ),
      child: Row(
        children: [
          CircleAvatar(
            radius: 30,
            backgroundColor: color.withOpacity(0.2),
            child: Text(widget.patientName[0], style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold, color: color)),
          ),
          const SizedBox(width: 16),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(widget.patientName, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
                const SizedBox(height: 4),
                Text("ID: ${widget.patientId} • ${widget.location}", style: TextStyle(color: Colors.grey.shade600)),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildClinicalInfo(String Function(String) t) {
    final diagnosis = _cardexData?['diagnosis'] ?? 'Pending Evaluation';
    final diet = _cardexData?['diet'] ?? 'Normal / As Targeted';

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _sectionTitle("Clinical Summary", Icons.analytics_outlined),
        const SizedBox(height: 12),
        _infoRow("Diagnosis", diagnosis),
        _infoRow("Diet Chart", diet),
      ],
    );
  }

  Widget _buildMedicationTable(String Function(String) t, Color color) {
    final schedules = _cardexData?['schedules'] as List? ?? [];
    List doses = [];
    if (schedules.isNotEmpty) {
      doses = schedules[0]['doses'] ?? [];
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _sectionTitle("Medication Orders", Icons.medication_rounded),
        const SizedBox(height: 12),
        Container(
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: Colors.grey.shade200),
          ),
          child: Table(
            columnWidths: const {
              0: FlexColumnWidth(2),
              1: FlexColumnWidth(1),
              2: FlexColumnWidth(1),
            },
            border: TableBorder.symmetric(inside: BorderSide(color: Colors.grey.shade200)),
            children: [
              TableRow(
                decoration: BoxDecoration(color: Colors.grey.shade50),
                children: const [
                  Padding(padding: EdgeInsets.all(12), child: Text("DRUG & DOSAGE", style: TextStyle(fontWeight: FontWeight.bold, fontSize: 10))),
                  Padding(padding: EdgeInsets.all(12), child: Text("ROUTE", style: TextStyle(fontWeight: FontWeight.bold, fontSize: 10))),
                  Padding(padding: EdgeInsets.all(12), child: Text("TIMING", style: TextStyle(fontWeight: FontWeight.bold, fontSize: 10))),
                ],
              ),
              if (doses.isEmpty)
                const TableRow(children: [
                  Padding(padding: EdgeInsets.all(16), child: Text("No active orders", style: TextStyle(fontStyle: FontStyle.italic))),
                  SizedBox(),
                  SizedBox(),
                ])
              else
                ...doses.map((d) => TableRow(
                  children: [
                    Padding(padding: EdgeInsets.all(12), child: Text("${d['medicineName']}\n${d['dosage']}", style: const TextStyle(fontSize: 13))),
                    Padding(padding: EdgeInsets.all(12), child: Text(d['route'] ?? 'Oral', style: const TextStyle(fontSize: 13))),
                    Padding(padding: EdgeInsets.all(12), child: Text(d['shift'] ?? 'Morning', style: const TextStyle(fontSize: 13))),
                  ],
                )),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildHistorySection(String Function(String) t, Color color) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _sectionTitle("Administration History", Icons.history_edu_rounded),
        const SizedBox(height: 12),
        const Center(
          child: Padding(
            padding: EdgeInsets.all(16),
            child: Text("Administration charts display real-time logs once synchronized.", 
                textAlign: TextAlign.center,
                style: TextStyle(color: Colors.grey, fontSize: 12, fontStyle: FontStyle.italic)),
          ),
        ),
      ],
    );
  }

  Widget _sectionTitle(String title, IconData icon) {
    return Row(
      children: [
        Icon(icon, size: 20, color: Colors.indigo),
        const SizedBox(width: 8),
        Text(title.toUpperCase(), style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Colors.indigo, letterSpacing: 1.2)),
      ],
    );
  }

  Widget _infoRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Row(
        children: [
          SizedBox(width: 100, child: Text(label, style: TextStyle(color: Colors.grey.shade600, fontSize: 13))),
          Expanded(child: Text(value, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13))),
        ],
      ),
    );
  }
}
