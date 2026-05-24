import 'package:mobile_app/core/theme/app_theme.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../providers/god_provider.dart';
import '../providers/auth_provider.dart';
import '../../data/repositories/god_repository.dart';
import 'login_screen.dart';
import 'god/enterprise_inquiries_tab.dart';

class GodDashboard extends ConsumerStatefulWidget {
  const GodDashboard({super.key});

  @override
  ConsumerState<GodDashboard> createState() => _GodDashboardState();
}

class _GodDashboardState extends ConsumerState<GodDashboard> {
  int _selectedIndex = 0;
  bool _isFulfilling = false;

  @override
  Widget build(BuildContext context) {

    return Scaffold(
      appBar: AppBar(
        title: const Text('Superadmin Dashboard'),
        backgroundColor: AppColors.primaryText, // Dark theme for God mode
        foregroundColor: Colors.white,
        actions: [
          IconButton(
            icon: const Icon(Icons.build_circle),
            onPressed: () {
              showDialog(
                context: context,
                builder: (ctx) => const _MaintenanceDialog(),
              );
            },
          ),
          IconButton(
            icon: const Icon(Icons.logout),
            onPressed: () {
              ref.read(authProvider.notifier).logout();
              Navigator.pushAndRemoveUntil(
                context,
                MaterialPageRoute(builder: (_) => LoginScreen()),
                (route) => false,
              );
            },
          )
        ],
      ),
      body: IndexedStack(
        index: _selectedIndex,
        children: [
          _buildOrganizationsTab(),
          _buildTransactionsTab(),
          const EnterpriseInquiriesTab(),
        ],
      ),
      bottomNavigationBar: BottomNavigationBar(
        currentIndex: _selectedIndex,
        onTap: (index) => setState(() => _selectedIndex = index),
        backgroundColor: AppColors.primaryText,
        selectedItemColor: AppColors.warning,
        unselectedItemColor: Colors.white54,
        items: const [
          BottomNavigationBarItem(icon: Icon(Icons.business), label: 'Organizations'),
          BottomNavigationBarItem(icon: Icon(Icons.receipt_long), label: 'Transactions'),
          BottomNavigationBarItem(icon: Icon(Icons.forum), label: 'Inquiries'),
        ],
      ),
    );
  }

  Widget _buildOrganizationsTab() {
    final organizations = ref.watch(godOrganizationsProvider);
    return RefreshIndicator(
      onRefresh: () async => ref.invalidate(godOrganizationsProvider),
      child: organizations.when(
        data: (orgs) => ListView.builder(
          padding: const EdgeInsets.all(16),
          itemCount: orgs.length,
          itemBuilder: (context, index) {
            final org = orgs[index];
            return Card(
              elevation: 4,
              margin: const EdgeInsets.only(bottom: 16),
              child: Padding(
                padding: const EdgeInsets.all(16.0),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(org['name'] ?? 'Unnamed Org', style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
                        Chip(
                          label: Text(org['status'] ?? 'Active', style: const TextStyle(color: Colors.white)),
                          backgroundColor: org['status'] == 'Suspended' ? AppColors.error : AppColors.success,
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    Text('Domain: ${org['subdomain']}.testify.software'),
                    const SizedBox(height: 8),
                    Text('Plan: ${org['subscription_plan']}'),
                  ],
                ),
              ),
            );
          },
        ),
        loading: () => const Center(child: CircularProgressIndicator(color: Colors.black)),
        error: (err, stack) => Center(child: Text('Error: $err', style: const TextStyle(color: AppColors.error))),
      ),
    );
  }

  Widget _buildTransactionsTab() {
    final transactions = ref.watch(godTransactionsProvider);
    return RefreshIndicator(
      onRefresh: () async => ref.invalidate(godTransactionsProvider),
      child: transactions.when(
        data: (txns) => ListView.builder(
          padding: const EdgeInsets.all(16),
          itemCount: txns.length,
          itemBuilder: (context, index) {
            final txn = txns[index];
            final status = txn['status'] ?? 'PENDING';
            return Card(
              elevation: 2,
              margin: const EdgeInsets.only(bottom: 12),
              child: ListTile(
                leading: Icon(
                  status == 'SUCCESS' ? Icons.check_circle : (status == 'FAILED' ? Icons.error : Icons.hourglass_empty),
                  color: status == 'SUCCESS' ? AppColors.success : (status == 'FAILED' ? AppColors.error : AppColors.warning),
                  size: 32,
                ),
                title: Text(txn['order_id'] ?? 'Unknown Order', style: const TextStyle(fontWeight: FontWeight.bold)),
                subtitle: Text('Plan: ${txn['plan_name']}\nAmount: ₹${txn['amount']}'),
                isThreeLine: true,
                trailing: Text(status, style: const TextStyle(fontWeight: FontWeight.bold)),
              ),
            );
          },
        ),
        loading: () => const Center(child: CircularProgressIndicator(color: Colors.black)),
        error: (err, stack) => Center(child: Text('Error: $err', style: const TextStyle(color: AppColors.error))),
      ),
    );
  }

  Widget _buildEnterpriseTab() {
    final requests = ref.watch(godEnterpriseRequestsProvider);
    return RefreshIndicator(
      onRefresh: () async => ref.invalidate(godEnterpriseRequestsProvider),
      child: requests.when(
        data: (reqs) => ListView.builder(
          padding: const EdgeInsets.all(16),
          itemCount: reqs.length,
          itemBuilder: (context, index) {
            final req = reqs[index];
            final bool isPaid = req['status'] == 'PAID';
            return Card(
              elevation: 4,
              color: isPaid ? AppColors.warning.withOpacity(0.1) : Colors.white,
              margin: const EdgeInsets.only(bottom: 16),
              child: Padding(
                padding: const EdgeInsets.all(16.0),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Organization ID: ${req['organization']}', style: const TextStyle(fontWeight: FontWeight.bold)),
                    const SizedBox(height: 8),
                    Text('Status: ${req['status']}'),
                    const SizedBox(height: 8),
                    Text('Requirements: ${req['requirements']}'),
                    if (isPaid) ...[
                      const SizedBox(height: 16),
                      SizedBox(
                        width: double.infinity,
                        child: ElevatedButton.icon(
                          icon: _isFulfilling ? const CircularProgressIndicator() : const Icon(Icons.flash_on),
                          label: const Text('POWER: Fulfill & Upgrade Plan'),
                          style: ElevatedButton.styleFrom(backgroundColor: AppColors.warning, foregroundColor: Colors.black, padding: const EdgeInsets.symmetric(vertical: 16)),
                          onPressed: _isFulfilling ? null : () async {
                            setState(() => _isFulfilling = true);
                            try {
                              final repo = ref.read(godRepositoryProvider);
                              await repo.upgradeOrganizationPlan(req['organization'], 'enterprise');
                              await repo.fulfillEnterpriseRequest(req['id']);
                              ref.invalidate(godEnterpriseRequestsProvider);
                              ref.invalidate(godOrganizationsProvider);
                              if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Enterprise FULFILLED!')));
                            } catch (e) {
                              if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Failed: $e')));
                            } finally {
                              if (mounted) setState(() => _isFulfilling = false);
                            }
                          },
                        ),
                      )
                    ]
                  ],
                ),
              ),
            );
          },
        ),
        loading: () => const Center(child: CircularProgressIndicator(color: Colors.black)),
        error: (err, stack) => Center(child: Text('Error: $err', style: const TextStyle(color: AppColors.error))),
      ),
    );
  }
}

class _MaintenanceDialog extends ConsumerStatefulWidget {
  const _MaintenanceDialog();
  @override
  ConsumerState<_MaintenanceDialog> createState() => _MaintenanceDialogState();
}

class _MaintenanceDialogState extends ConsumerState<_MaintenanceDialog> {
  bool _enabled = false;
  final _msgCtrl = TextEditingController(text: 'System is down for maintenance.');
  bool _isLoading = false;

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: const Text('Platform Maintenance'),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          SwitchListTile(
            title: const Text('Enable Kill Switch'),
            value: _enabled,
            onChanged: (val) => setState(() => _enabled = val),
          ),
          if (_enabled)
            TextField(
              controller: _msgCtrl,
              decoration: const InputDecoration(labelText: 'Maintenance Message'),
              maxLines: 2,
            ),
        ],
      ),
      actions: [
        TextButton(onPressed: () => Navigator.pop(context), child: const Text('Cancel')),
        ElevatedButton(
          onPressed: _isLoading ? null : () async {
            setState(() => _isLoading = true);
            try {
              await ref.read(godRepositoryProvider).setMaintenanceMode(_enabled, _msgCtrl.text);
              if (context.mounted) Navigator.pop(context);
            } catch (e) {
              if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Error: $e')));
            } finally {
              setState(() => _isLoading = false);
            }
          },
          child: _isLoading ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator()) : const Text('Save'),
        ),
      ],
    );
  }
}
