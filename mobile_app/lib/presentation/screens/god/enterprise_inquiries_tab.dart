import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import '../../../core/theme/app_theme.dart';
import '../../providers/god_provider.dart';
import 'enterprise_inquiry_detail_screen.dart';

class EnterpriseInquiriesTab extends ConsumerWidget {
  const EnterpriseInquiriesTab({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final requestsAsync = ref.watch(godEnterpriseRequestsProvider);

    return requestsAsync.when(
      loading: () => const Center(child: CircularProgressIndicator()),
      error: (e, st) => Center(child: Text('Error: $e', style: const TextStyle(color: AppColors.error))),
      data: (requests) {
        if (requests.isEmpty) {
          return const Center(child: Text('No enterprise inquiries found.', style: TextStyle(color: Colors.white70)));
        }

        return RefreshIndicator(
          onRefresh: () async {
            return ref.refresh(godEnterpriseRequestsProvider.future);
          },
          child: ListView.builder(
            padding: const EdgeInsets.all(16),
            itemCount: requests.length,
            itemBuilder: (context, index) {
              final req = requests[index];
              return _buildRequestCard(context, ref, req);
            },
          ),
        );
      },
    );
  }

  Widget _buildRequestCard(BuildContext context, WidgetRef ref, Map<String, dynamic> req) {
    final orgName = req['organization_name'] ?? 'Unknown Org';
    final status = req['status'] ?? 'PENDING';
    final requestedAt = req['requested_at'] != null 
        ? DateFormat('MMM dd, yyyy').format(DateTime.parse(req['requested_at']))
        : '';
    final email = req['contact_email'] ?? '';
    
    Color statusColor;
    switch (status) {
      case 'PENDING':
      case 'QUOTED':
      case 'NEGOTIATING':
      case 'PAYMENT_PENDING':
        statusColor = AppColors.warning;
        break;
      case 'PAID':
      case 'FULFILLED':
        statusColor = AppColors.success;
        break;
      case 'REJECTED':
      case 'CANCELLED':
        statusColor = AppColors.error;
        break;
      default:
        statusColor = Colors.grey;
    }

    return Card(
      color: const Color(0xFF1E1E1E), // Dark theme card
      margin: const EdgeInsets.only(bottom: 12),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
        side: BorderSide(color: statusColor.withOpacity(0.5), width: 1),
      ),
      child: ListTile(
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        title: Text(orgName, style: const TextStyle(fontWeight: FontWeight.bold, color: Colors.white)),
        subtitle: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const SizedBox(height: 4),
            Text(email, style: const TextStyle(color: Colors.white70, fontSize: 12)),
            const SizedBox(height: 4),
            Text('Requested: $requestedAt', style: const TextStyle(color: Colors.white54, fontSize: 12)),
          ],
        ),
        trailing: Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
          decoration: BoxDecoration(
            color: statusColor.withOpacity(0.2),
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: statusColor),
          ),
          child: Text(
            status,
            style: TextStyle(color: statusColor, fontSize: 12, fontWeight: FontWeight.bold),
          ),
        ),
        onTap: () {
          Navigator.push(
            context,
            MaterialPageRoute(
              builder: (context) => EnterpriseInquiryDetailScreen(request: req),
            ),
          ).then((_) {
            // Refresh when coming back
            ref.refresh(godEnterpriseRequestsProvider);
          });
        },
      ),
    );
  }
}
