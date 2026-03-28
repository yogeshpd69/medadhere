import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import '../locale/app_locale.dart';
import '../api_config.dart';
import '../services/auth_service.dart';

class ChatbotScreen extends StatefulWidget {
  final String role; // 'patient', 'nurse', or 'doctor'
  final String? conversationDate; // Optional date 'YYYY-MM-DD' to load initially
  const ChatbotScreen({super.key, required this.role, this.conversationDate});

  @override
  State<ChatbotScreen> createState() => _ChatbotScreenState();
}

class _ChatbotScreenState extends State<ChatbotScreen> {
  final TextEditingController _controller = TextEditingController();
  final ScrollController _scrollController = ScrollController();
  final GlobalKey<ScaffoldState> _scaffoldKey = GlobalKey<ScaffoldState>();

  final List<_Msg> _messages = [];
  List<dynamic> _conversationHistory = [];
  bool _isTyping = false;

  // Drawer / history state
  String? _activeConversationId;
  List<dynamic> _drawerConversations = [];
  bool _drawerLoading = false;

  bool get isMedicalStaff => widget.role == 'nurse' || widget.role == 'doctor';
  Color get primaryColor => widget.role == 'nurse'
      ? Colors.indigo
      : widget.role == 'doctor'
          ? Colors.deepOrange
          : Colors.teal;

  String get _welcomeMessage => isMedicalStaff
      ? 'Hello! I\'m your Clinical AI Assistant. I can help clarify clinical terms, explain lab results, or provide evidence-based guidelines. How can I assist you today?'
      : 'Hello! I\'m your MedAdhere Health Assistant. I can explain your medications, help interpret your lab reports, or answer general health questions. How can I help you today?';

  @override
  void initState() {
    super.initState();
    _activeConversationId = null;
    _messages.add(_Msg(false, _welcomeMessage));
    _loadHistory();
    _loadDrawerConversations();
  }

  @override
  void dispose() {
    _controller.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  // ── Drawer helpers ──────────────────────────────────────────────────────────

  Future<void> _loadDrawerConversations() async {
    final token = await AuthService.getToken();
    if (token == null) return;
    if (mounted) setState(() => _drawerLoading = true);
    try {
      final response = await http.get(
        Uri.parse('${ApiConfig.baseUrl}/${widget.role}/chatbot/conversations'),
        headers: {
          'Authorization': 'Bearer $token',
          'Content-Type': 'application/json',
        },
      );
      if (response.statusCode == 200 && mounted) {
        final data = jsonDecode(response.body);
        setState(() => _drawerConversations = data['conversations'] ?? []);
      }
    } catch (_) {}
    if (mounted) setState(() => _drawerLoading = false);
  }

  void _switchConversation(String? id) {
    setState(() {
      _activeConversationId = id;
      _messages.clear();
      _conversationHistory = [];
      _messages.add(_Msg(false, _welcomeMessage));
    });
    _loadHistory();
    _scaffoldKey.currentState?.closeDrawer();
  }

  void _newChat() {
    setState(() {
      _activeConversationId = null;
      _messages.clear();
      _conversationHistory = [];
      _messages.add(_Msg(false, _welcomeMessage));
    });
    _scaffoldKey.currentState?.closeDrawer();
  }

  // ── Chat logic ──────────────────────────────────────────────────────────────

  Future<void> _loadHistory() async {
    final token = await AuthService.getToken();
    if (token == null) return;
    try {
      String endpoint = '${ApiConfig.baseUrl}/${widget.role}/chatbot/history';
      if (_activeConversationId != null) {
        endpoint += '?conversationId=$_activeConversationId';
      }
      final response = await http.get(
        Uri.parse(endpoint),
        headers: {
          'Authorization': 'Bearer $token',
          'Content-Type': 'application/json',
        },
      );
      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        if (data['found'] == true && data['history'] != null) {
          if (mounted) {
            setState(() {
              _conversationHistory = data['history'];
              for (var msg in _conversationHistory) {
                final role = msg['role'];
                final text = msg['content'] ?? msg['parts']?[0]?['text'] ?? '';
                if (role == 'user') {
                  _messages.add(_Msg(true, text));
                } else if (role == 'assistant' || role == 'model') {
                  _messages.add(_Msg(false, text));
                }
              }
            });
            _scrollToBottom();
          }
        }
      }
    } catch (e) {
      print('Failed to load history: $e');
    }
  }

  Future<void> _send() async {
    final text = _controller.text.trim();
    if (text.isEmpty) return;
    setState(() {
      _messages.add(_Msg(true, text));
      _isTyping = true;
    });
    _controller.clear();
    _scrollToBottom();

    final token = await AuthService.getToken();
    if (token == null) {
      _addError("Authentication error. Please log in again.");
      return;
    }
    try {
      final response = await http.post(
        Uri.parse('${ApiConfig.baseUrl}/${widget.role}/chatbot'),
        headers: {
          'Authorization': 'Bearer $token',
          'Content-Type': 'application/json',
        },
        body: jsonEncode({
          'message': text,
          'useServerHistory': true,
          'conversationId': _activeConversationId,
        }),
      );
      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        if (mounted) {
          setState(() {
            _isTyping = false;
            _messages.add(_Msg(false, data['reply'] ?? 'Empty response from AI.'));
            if (data['updatedHistory'] != null) {
              _conversationHistory = data['updatedHistory'];
            }
            if (data['conversationId'] != null) {
              _activeConversationId = data['conversationId'];
            }
          });
          _scrollToBottom();
          _loadDrawerConversations(); // Refresh drawer after sending
        }
      } else if (response.statusCode == 503 || response.statusCode == 500) {
        final data = jsonDecode(response.body);
        _addError(data['message'] ?? "AI service is currently unavailable.");
      } else {
        _addError("Server error (${response.statusCode}): Failed to communicate with AI.");
      }
    } catch (e) {
      _addError("Network error: Check your connection.");
    }
  }

  void _addError(String msg) {
    if (!mounted) return;
    setState(() {
      _isTyping = false;
      _messages.add(_Msg(false, msg));
    });
    _scrollToBottom();
  }

  void _scrollToBottom() {
    Future.delayed(const Duration(milliseconds: 100), () {
      if (_scrollController.hasClients) {
        _scrollController.animateTo(
          _scrollController.position.maxScrollExtent,
          duration: const Duration(milliseconds: 300),
          curve: Curves.easeOut,
        );
      }
    });
  }

  String _formatDrawerDate(String? isoString) {
    if (isoString == null) return '';
    try {
      final date = DateTime.parse(isoString).toLocal();
      final now = DateTime.now();
      if (date.year == now.year && date.month == now.month && date.day == now.day) return 'Today';
      if (date.year == now.year && date.month == now.month && date.day == now.day - 1) return 'Yesterday';
      return '${date.year}-${date.month.toString().padLeft(2, '0')}-${date.day.toString().padLeft(2, '0')}';
    } catch (_) {
      return '';
    }
  }

  // ── Drawer widget ───────────────────────────────────────────────────────────

  Widget _buildDrawer() {
    return Drawer(
      child: Column(
        children: [
          // Header
          Container(
            width: double.infinity,
            padding: const EdgeInsets.fromLTRB(20, 56, 20, 24),
            decoration: BoxDecoration(
              gradient: LinearGradient(
                colors: [primaryColor, primaryColor.withOpacity(0.75)],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Icon(Icons.auto_awesome, color: Colors.white, size: 32),
                const SizedBox(height: 12),
                const Text('AI Chat History',
                    style: TextStyle(color: Colors.white, fontSize: 20, fontWeight: FontWeight.bold)),
                Text(
                  '${widget.role[0].toUpperCase()}${widget.role.substring(1)} Assistant',
                  style: TextStyle(color: Colors.white.withOpacity(0.7), fontSize: 13),
                ),
              ],
            ),
          ),

          // New Chat button
          Padding(
            padding: const EdgeInsets.all(12),
            child: TextButton.icon(
              onPressed: _newChat,
              icon: Icon(Icons.add_comment_outlined, color: primaryColor),
              label: Text('New Chat',
                  style: TextStyle(color: primaryColor, fontWeight: FontWeight.bold, fontSize: 15)),
              style: TextButton.styleFrom(
                backgroundColor: primaryColor.withOpacity(0.08),
                minimumSize: const Size(double.infinity, 48),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
              ),
            ),
          ),

          const Divider(height: 1),

          // Conversation list
          Expanded(
            child: _drawerLoading
                ? const Center(child: CircularProgressIndicator())
                : _drawerConversations.isEmpty
                    ? Center(
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Icon(Icons.chat_bubble_outline, size: 48, color: Colors.grey.shade300),
                            const SizedBox(height: 8),
                            Text('No history yet', style: TextStyle(color: Colors.grey.shade400)),
                          ],
                        ),
                      )
                    : ListView.builder(
                        padding: const EdgeInsets.symmetric(vertical: 8),
                        itemCount: _drawerConversations.length,
                        itemBuilder: (_, i) {
                          final conv = _drawerConversations[i];
                          final idStr = conv['id'].toString();
                          final title = conv['title'] ?? 'Chat Session';
                          final date = _formatDrawerDate(conv['updatedAt'] ?? conv['createdAt']);
                          final isActive = _activeConversationId == idStr;
                          return ListTile(
                            selected: isActive,
                            selectedTileColor: primaryColor.withOpacity(0.08),
                            leading: CircleAvatar(
                              backgroundColor: primaryColor.withOpacity(0.1),
                              child: Icon(Icons.psychology, color: primaryColor, size: 18),
                            ),
                            title: Text(title,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w500)),
                            subtitle: Text(date,
                                style: TextStyle(fontSize: 11, color: Colors.grey.shade500)),
                            trailing: isActive
                                ? Icon(Icons.check_circle, color: primaryColor, size: 16)
                                : null,
                            onTap: () => _switchConversation(idStr),
                          );
                        },
                      ),
          ),
        ],
      ),
    );
  }

  // ── Build ───────────────────────────────────────────────────────────────────

  @override
  Widget build(BuildContext context) {
    final t = LocaleProvider.of(context).t;
    final title = widget.role == 'patient' ? t('chatbot.patient_title') : t('chatbot.nurse_title');

    return Scaffold(
      key: _scaffoldKey,
      drawer: _buildDrawer(),
      appBar: AppBar(
        title: Text(title),
        backgroundColor: primaryColor,
        foregroundColor: Colors.white,
        leading: IconButton(
          icon: const Icon(Icons.menu_rounded),
          onPressed: () => _scaffoldKey.currentState?.openDrawer(),
          tooltip: 'Chat History',
        ),
      ),
      body: Column(
        children: [
          // Disclaimer
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            color: Colors.amber.shade50,
            child: Row(
              children: [
                Icon(Icons.info_outline, color: Colors.amber.shade700, size: 18),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(t('chatbot.disclaimer'),
                      style: TextStyle(fontSize: 12, color: Colors.amber.shade800)),
                ),
              ],
            ),
          ),

          // Messages
          Expanded(
            child: ListView.builder(
              controller: _scrollController,
              padding: const EdgeInsets.all(16),
              itemCount: _messages.length + (_isTyping ? 1 : 0),
              itemBuilder: (ctx, i) {
                if (i == _messages.length && _isTyping) {
                  return Align(
                    alignment: Alignment.centerLeft,
                    child: Container(
                      margin: const EdgeInsets.only(bottom: 8),
                      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                      decoration: BoxDecoration(
                          color: Colors.grey.shade100, borderRadius: BorderRadius.circular(16)),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          SizedBox(
                              width: 16,
                              height: 16,
                              child: CircularProgressIndicator(strokeWidth: 2, color: primaryColor)),
                          const SizedBox(width: 10),
                          Text(t('chatbot.thinking'),
                              style: TextStyle(color: Colors.grey.shade600, fontSize: 13)),
                        ],
                      ),
                    ),
                  );
                }
                final msg = _messages[i];
                final bool isAi = !msg.isUser;
                return Align(
                  alignment: msg.isUser ? Alignment.centerRight : Alignment.centerLeft,
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      if (isAi) ...[
                        CircleAvatar(
                          radius: 14,
                          backgroundColor: primaryColor.withOpacity(0.1),
                          child: Icon(Icons.auto_awesome, size: 14, color: primaryColor),
                        ),
                        const SizedBox(width: 8),
                      ],
                      Flexible(
                        child: Container(
                          margin: const EdgeInsets.only(bottom: 12),
                          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                          decoration: BoxDecoration(
                            gradient: msg.isUser
                                ? LinearGradient(
                                    colors: [primaryColor, primaryColor.withOpacity(0.8)],
                                    begin: Alignment.topLeft,
                                    end: Alignment.bottomRight,
                                  )
                                : null,
                            color: isAi ? Colors.white : null,
                            borderRadius: BorderRadius.only(
                              topLeft: const Radius.circular(20),
                              topRight: const Radius.circular(20),
                              bottomLeft: Radius.circular(msg.isUser ? 20 : 4),
                              bottomRight: Radius.circular(msg.isUser ? 4 : 20),
                            ),
                            boxShadow: [
                              BoxShadow(
                                  color: Colors.black.withOpacity(0.03),
                                  blurRadius: 8,
                                  offset: const Offset(0, 4)),
                            ],
                            border: isAi ? Border.all(color: Colors.grey.shade100) : null,
                          ),
                          child: Text(
                            msg.text,
                            style: TextStyle(
                                color: msg.isUser ? Colors.white : Colors.black87,
                                fontSize: 14,
                                height: 1.5),
                          ),
                        ),
                      ),
                      if (msg.isUser) const SizedBox(width: 8),
                    ],
                  ),
                );
              },
            ),
          ),

          // Input
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: Colors.white,
              boxShadow: [
                BoxShadow(
                    color: Colors.black.withOpacity(0.05),
                    blurRadius: 10,
                    offset: const Offset(0, -2))
              ],
            ),
            child: Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: _controller,
                    decoration: InputDecoration(
                      hintText:
                          isMedicalStaff ? t('chatbot.nurse_hint') : t('chatbot.patient_hint'),
                      border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(24), borderSide: BorderSide.none),
                      filled: true,
                      fillColor: Colors.grey.shade100,
                      contentPadding:
                          const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
                    ),
                    onSubmitted: (_) => _send(),
                  ),
                ),
                const SizedBox(width: 8),
                CircleAvatar(
                  backgroundColor: primaryColor,
                  radius: 22,
                  child: IconButton(
                    icon: const Icon(Icons.send_rounded, color: Colors.white, size: 20),
                    onPressed: _send,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _Msg {
  final bool isUser;
  final String text;
  const _Msg(this.isUser, this.text);
}
