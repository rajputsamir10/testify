import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import '../../../core/theme/app_theme.dart';
import '../../providers/god_provider.dart';
import '../../../data/repositories/god_repository.dart';
import '../../../core/utils/error_handler.dart';

class EnterpriseInquiryDetailScreen extends ConsumerStatefulWidget {
  final Map<String, dynamic> request;

  const EnterpriseInquiryDetailScreen({super.key, required this.request});

  @override
  ConsumerState<EnterpriseInquiryDetailScreen> createState() => _EnterpriseInquiryDetailScreenState();
}

class _EnterpriseInquiryDetailScreenState extends ConsumerState<EnterpriseInquiryDetailScreen> {
  late Map<String, dynamic> req;
  final TextEditingController _msgController = TextEditingController();
  final ScrollController _scrollController = ScrollController();
  bool _isSending = false;
  bool _isUpdatingStatus = false;

  @override
  void initState() {
    super.initState();
    req = Map<String, dynamic>.from(widget.request);
  }

  @override
  void dispose() {
    _msgController.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  Future<void> _updateStatus(String newStatus) async {
    setState(() => _isUpdatingStatus = true);
    try {
      await ref.read(godRepositoryProvider).updateEnterpriseRequestStatus(req['id'], newStatus);
      setState(() {
        req['status'] = newStatus;
      });
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Status updated to $newStatus')));
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(ErrorHandler.getErrorMessage(e))));
      }
    } finally {
      if (mounted) setState(() => _isUpdatingStatus = false);
    }
  }

  Future<void> _fulfillRequest() async {
    setState(() => _isUpdatingStatus = true);
    try {
      await ref.read(godRepositoryProvider).fulfillEnterpriseRequest(req['id']);
      setState(() {
        req['status'] = 'FULFILLED';
      });
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Plan Fulfilled & Activated successfully!')));
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(ErrorHandler.getErrorMessage(e))));
      }
    } finally {
      if (mounted) setState(() => _isUpdatingStatus = false);
    }
  }

  Future<void> _sendMessage() async {
    final text = _msgController.text.trim();
    if (text.isEmpty) return;

    setState(() => _isSending = true);
    try {
      await ref.read(godRepositoryProvider).sendEnterpriseRequestMessage(req['id'], text);
      _msgController.clear();
      ref.refresh(godEnterpriseRequestMessagesProvider(req['id']));
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(ErrorHandler.getErrorMessage(e))));
      }
    } finally {
      if (mounted) setState(() => _isSending = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Inquiry Details'),
      ),
      body: Column(
        children: [
          _buildHeader(),
          const Divider(height: 1),
          Expanded(child: _buildChatArea()),
          _buildMessageInput(),
        ],
      ),
    );
  }

  Widget _buildHeader() {
    final status = req['status'] as String;
    
    return Container(
      padding: const EdgeInsets.all(16),
      color: const Color(0xFF1E1E1E),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(req['organization_name'] ?? 'Unknown Org', style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold, color: Colors.white)),
          const SizedBox(height: 8),
          Text('Email: ${req['contact_email']}', style: const TextStyle(color: Colors.white70)),
          if (req['phone_number'] != null && req['phone_number'].toString().isNotEmpty)
            Text('Phone: ${req['phone_number']}', style: const TextStyle(color: Colors.white70)),
          Text('Company Size: ${req['company_size'] ?? 'N/A'}', style: const TextStyle(color: Colors.white70)),
          const SizedBox(height: 8),
          const Text('Requirements:', style: TextStyle(fontWeight: FontWeight.bold, color: Colors.white)),
          Text(req['requirements'] ?? 'None', style: const TextStyle(color: Colors.white70)),
          const SizedBox(height: 16),
          Row(
            children: [
              const Text('Status: ', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
              Expanded(
                child: DropdownButton<String>(
                  value: ['PENDING', 'QUOTED', 'NEGOTIATING', 'PAYMENT_PENDING', 'PAID', 'FULFILLED', 'REJECTED', 'CANCELLED'].contains(status) ? status : null,
                  dropdownColor: const Color(0xFF2C2C2C),
                  style: const TextStyle(color: Colors.white),
                  isExpanded: true,
                  items: const [
                    DropdownMenuItem(value: 'PENDING', child: Text('PENDING')),
                    DropdownMenuItem(value: 'QUOTED', child: Text('QUOTED')),
                    DropdownMenuItem(value: 'NEGOTIATING', child: Text('NEGOTIATING')),
                    DropdownMenuItem(value: 'PAYMENT_PENDING', child: Text('PAYMENT_PENDING')),
                    DropdownMenuItem(value: 'PAID', child: Text('PAID')),
                    DropdownMenuItem(value: 'FULFILLED', child: Text('FULFILLED')),
                    DropdownMenuItem(value: 'REJECTED', child: Text('REJECTED')),
                    DropdownMenuItem(value: 'CANCELLED', child: Text('CANCELLED')),
                  ],
                  onChanged: _isUpdatingStatus ? null : (val) {
                    if (val != null && val != status) {
                      _updateStatus(val);
                    }
                  },
                ),
              ),
            ],
          ),
          if (status == 'PAID') ...[
            const SizedBox(height: 16),
            ElevatedButton.icon(
              onPressed: _isUpdatingStatus ? null : _fulfillRequest,
              style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.success,
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(vertical: 12),
              ),
              icon: const Icon(Icons.check_circle),
              label: const Text('Fulfill / Activate Plan', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
            ),
          ]
        ],
      ),
    );
  }

  Widget _buildChatArea() {
    final messagesAsync = ref.watch(godEnterpriseRequestMessagesProvider(req['id']));

    return messagesAsync.when(
      loading: () => const Center(child: CircularProgressIndicator()),
      error: (e, st) => Center(child: Text('Error loading messages: $e')),
      data: (messages) {
        if (messages.isEmpty) {
          return const Center(child: Text('No messages yet.'));
        }

        return ListView.builder(
          controller: _scrollController,
          padding: const EdgeInsets.all(16),
          itemCount: messages.length,
          itemBuilder: (context, index) {
            final msg = messages[index];
            final isGod = msg['is_from_god'] == true;
            
            return Align(
              alignment: isGod ? Alignment.centerRight : Alignment.centerLeft,
              child: Container(
                margin: const EdgeInsets.only(bottom: 12),
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                decoration: BoxDecoration(
                  color: isGod ? AppColors.primary : const Color(0xFF333333),
                  borderRadius: BorderRadius.circular(16).copyWith(
                    bottomRight: isGod ? const Radius.circular(0) : const Radius.circular(16),
                    bottomLeft: !isGod ? const Radius.circular(0) : const Radius.circular(16),
                  ),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      msg['message'] ?? '',
                      style: const TextStyle(color: Colors.white, fontSize: 15),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      msg['created_at'] != null ? DateFormat('MMM dd, HH:mm').format(DateTime.parse(msg['created_at']).toLocal()) : '',
                      style: TextStyle(color: Colors.white.withOpacity(0.6), fontSize: 10),
                    ),
                  ],
                ),
              ),
            );
          },
        );
      },
    );
  }

  Widget _buildMessageInput() {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 8),
      color: const Color(0xFF1E1E1E),
      child: SafeArea(
        child: Row(
          children: [
            Expanded(
              child: TextField(
                controller: _msgController,
                style: const TextStyle(color: Colors.white),
                decoration: InputDecoration(
                  hintText: 'Type a message...',
                  hintStyle: const TextStyle(color: Colors.white54),
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(24),
                    borderSide: BorderSide.none,
                  ),
                  filled: true,
                  fillColor: const Color(0xFF333333),
                  contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                ),
                maxLines: null,
                textInputAction: TextInputAction.send,
                onSubmitted: (_) => _sendMessage(),
              ),
            ),
            const SizedBox(width: 8),
            CircleAvatar(
              backgroundColor: AppColors.primary,
              child: _isSending
                  ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2))
                  : IconButton(
                      icon: const Icon(Icons.send, color: Colors.white, size: 20),
                      onPressed: _sendMessage,
                    ),
            ),
          ],
        ),
      ),
    );
  }
}
