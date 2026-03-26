import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import '../locale/app_locale.dart';
import '../api_config.dart';
import '../services/auth_service.dart';

class ChatbotScreen extends StatefulWidget {
  final String role; // 'patient', 'nurse', or 'doctor'
  final String? conversationDate; // Optional date 'YYYY-MM-DD'
  const ChatbotScreen({super.key, required this.role, this.conversationDate});

  @override
  State<ChatbotScreen> createState() => _ChatbotScreenState();
}

class _ChatbotScreenState extends State<ChatbotScreen> {
  final TextEditingController _controller = TextEditingController();
  final ScrollController _scrollController = ScrollController();
  final List<_Msg> _messages = [];
  List<dynamic> _conversationHistory = [];
  bool _isTyping = false;

  bool get isMedicalStaff => widget.role == 'nurse' || widget.role == 'doctor';
  Color get primaryColor => widget.role == 'nurse' 
      ? Colors.indigo 
      : widget.role == 'doctor' 
          ? Colors.deepOrange 
          : Colors.teal;

  @override
  void initState() {
    super.initState();
    _messages.add(_Msg(
      false,
      isMedicalStaff
          ? 'Hello! I\'m your Clinical AI Assistant. I can help clarify clinical terms, explain lab results, or provide evidence-based guidelines. How can I assist you today?'
          : 'Hello! I\'m your MedAdhere Health Assistant. I can explain your medications, help interpret your lab reports, or answer general health questions. How can I help you today?',
    ));
    // Load history when initialized
    _loadHistory();
  }

  Future<void> _loadHistory() async {
    final token = await AuthService.getToken();
    if (token == null) return;

    try {
      String endpoint = '${ApiConfig.baseUrl}/${widget.role}/chatbot/history';
      if (widget.conversationDate != null) {
        endpoint += '?date=${widget.conversationDate}';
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
              // Add history to _messages (skip the very first system message if any)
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
          'useServerHistory': true, // Use history maintained on the server
          'conversationHistory': _conversationHistory, // Also send local context as fallback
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
          });
          _scrollToBottom();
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

  @override
  Widget build(BuildContext context) {
    final t = LocaleProvider.of(context).t;
    final title = widget.role == 'patient' ? t('chatbot.patient_title') : t('chatbot.nurse_title');

    return Scaffold(
      appBar: AppBar(
        title: Text(title),
        backgroundColor: primaryColor,
        foregroundColor: Colors.white,
      ),
      body: Column(
        children: [
          // Disclaimer for all users to remind them it's AI
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            color: Colors.amber.shade50,
            child: Row(
              children: [
                Icon(Icons.info_outline, color: Colors.amber.shade700, size: 18),
                const SizedBox(width: 8),
                Expanded(child: Text(t('chatbot.disclaimer'), style: TextStyle(fontSize: 12, color: Colors.amber.shade800))),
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
                      decoration: BoxDecoration(color: Colors.grey.shade100, borderRadius: BorderRadius.circular(16)),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2, color: primaryColor)),
                          const SizedBox(width: 10),
                          Text(t('chatbot.thinking'), style: TextStyle(color: Colors.grey.shade600, fontSize: 13)),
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
                            gradient: msg.isUser ? LinearGradient(
                              colors: [primaryColor, primaryColor.withOpacity(0.8)],
                              begin: Alignment.topLeft,
                              end: Alignment.bottomRight,
                            ) : null,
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
                                offset: const Offset(0, 4),
                              ),
                            ],
                            border: isAi ? Border.all(color: Colors.grey.shade100) : null,
                          ),
                          child: Text(
                            msg.text, 
                            style: TextStyle(
                              color: msg.isUser ? Colors.white : Colors.black87, 
                              fontSize: 14, 
                              height: 1.5,
                            ),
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
              boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.05), blurRadius: 10, offset: const Offset(0, -2))],
            ),
            child: Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: _controller,
                    decoration: InputDecoration(
                      hintText: isMedicalStaff ? t('chatbot.nurse_hint') : t('chatbot.patient_hint'),
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(24), borderSide: BorderSide.none),
                      filled: true,
                      fillColor: Colors.grey.shade100,
                      contentPadding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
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
