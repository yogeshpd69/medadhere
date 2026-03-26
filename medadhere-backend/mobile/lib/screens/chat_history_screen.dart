import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import '../api_config.dart';
import '../services/auth_service.dart';
import '../services/cache_service.dart';
import '../locale/app_locale.dart';
import 'chatbot_screen.dart';

class ChatHistoryScreen extends StatefulWidget {
  final String role; // 'patient', 'nurse', or 'doctor'
  const ChatHistoryScreen({super.key, required this.role});

  @override
  State<ChatHistoryScreen> createState() => _ChatHistoryScreenState();
}

class _ChatHistoryScreenState extends State<ChatHistoryScreen> {
  bool _loading = true;
  List<dynamic> _conversations = [];

  Color get primaryColor => widget.role == 'nurse' 
      ? Colors.indigo 
      : widget.role == 'doctor' 
          ? Colors.deepOrange 
          : Colors.teal;

  @override
  void initState() {
    super.initState();
    _fetchConversations();
  }

  Future<void> _fetchConversations() async {
    final token = await AuthService.getToken();
    if (token == null) return;

    final cacheKey = 'chats_${widget.role}';

    // 1. Try to load from cache first
    final cachedData = await CacheService.get(cacheKey);
    if (cachedData != null && mounted) {
      setState(() {
        _conversations = cachedData['conversations'] ?? [];
        _loading = false;
      });
    }

    try {
      final response = await http.get(
        Uri.parse('${ApiConfig.baseUrl}/${widget.role}/chatbot/conversations'),
        headers: {
          'Authorization': 'Bearer $token',
          'Content-Type': 'application/json',
        },
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        
        // Update cache
        await CacheService.cache(cacheKey, data, ttl: const Duration(minutes: 10));

        if (mounted) {
          setState(() {
            _conversations = data['conversations'] ?? [];
            _loading = false;
          });
        }
      } else {
        if (mounted) setState(() => _loading = false);
      }
    } catch (e) {
      print('Failed to load conversations: $e');
      if (mounted) setState(() => _loading = false);
    }
  }

  String _formatDate(String isoString) {
    try {
      final date = DateTime.parse(isoString).toLocal();
      final now = DateTime.now();
      final t = LocaleProvider.of(context).t;
      if (date.year == now.year && date.month == now.month && date.day == now.day) {
        return t('chatbot.today');
      } else if (date.year == now.year && date.month == now.month && date.day == now.day - 1) {
        return t('chatbot.yesterday');
      }
      return '${date.year}-${date.month.toString().padLeft(2, '0')}-${date.day.toString().padLeft(2, '0')}';
    } catch (e) {
      return '';
    }
  }

  void _openChat(String? dateStr) async {
    await Navigator.push(
      context,
      MaterialPageRoute(
        builder: (_) => ChatbotScreen(
          role: widget.role,
          conversationDate: dateStr,
        ),
      ),
    );
    // Refresh history when coming back in case a new message was sent
    _fetchConversations();
  }

  @override
  Widget build(BuildContext context) {
    final t = LocaleProvider.of(context).t;

    return Scaffold(
      backgroundColor: Colors.grey.shade50,
      appBar: AppBar(
        title: Text(t('chatbot.history_title'), style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
        backgroundColor: primaryColor,
        iconTheme: const IconThemeData(color: Colors.white),
        elevation: 0,
      ),
      body: _loading 
          ? const Center(child: CircularProgressIndicator())
          : _conversations.isEmpty
              ? Center(
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(Icons.chat_bubble_outline, size: 80, color: Colors.grey.shade400),
                      const SizedBox(height: 16),
                      Text(t('chatbot.no_chats'), style: TextStyle(color: Colors.grey.shade600, fontSize: 18)),
                      const SizedBox(height: 24),
                      ElevatedButton.icon(
                        onPressed: () => _openChat(null),
                        icon: const Icon(Icons.add),
                        label: Text(t('chatbot.start_new')),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: primaryColor,
                          foregroundColor: Colors.white,
                        ),
                      )
                    ],
                  ),
                )
              : ListView.builder(
                  padding: const EdgeInsets.all(16),
                  itemCount: _conversations.length,
                  itemBuilder: (context, index) {
                    final conv = _conversations[index];
                    final dateStr = conv['id'].toString().split('_').last; // e.g., userId_YYYY-MM-DD
                    final title = conv['title'] ?? t('chatbot.new_conv');
                    final date = _formatDate(conv['updatedAt'] ?? conv['createdAt']);
                    
                    return Card(
                      margin: const EdgeInsets.only(bottom: 12),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                      child: InkWell(
                        borderRadius: BorderRadius.circular(16),
                        onTap: () => _openChat(dateStr),
                        child: Padding(
                          padding: const EdgeInsets.all(16),
                          child: Row(
                            children: [
                              Container(
                                padding: const EdgeInsets.all(12),
                                decoration: BoxDecoration(
                                  color: primaryColor.withOpacity(0.1),
                                  borderRadius: BorderRadius.circular(12),
                                ),
                                child: Icon(Icons.psychology, color: primaryColor),
                              ),
                              const SizedBox(width: 16),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      title,
                                      style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                    ),
                                    const SizedBox(height: 4),
                                    Row(
                                      children: [
                                        Icon(Icons.calendar_today, size: 12, color: Colors.grey.shade500),
                                        const SizedBox(width: 4),
                                        Text(date, style: TextStyle(color: Colors.grey.shade500, fontSize: 12)),
                                        const SizedBox(width: 12),
                                        Icon(Icons.message, size: 12, color: Colors.grey.shade500),
                                        const SizedBox(width: 4),
                                        Text('${conv['messageCount']} msgs', style: TextStyle(color: Colors.grey.shade500, fontSize: 12)),
                                      ],
                                    ),
                                  ],
                                ),
                              ),
                              Icon(Icons.chevron_right, color: Colors.grey.shade400),
                            ],
                          ),
                        ),
                      ),
                    );
                  },
                ),
      floatingActionButton: _conversations.isNotEmpty
          ? FloatingActionButton(
              backgroundColor: primaryColor,
              onPressed: () => _openChat(null),
              child: const Icon(Icons.add, color: Colors.white),
            )
          : null,
    );
  }
}
