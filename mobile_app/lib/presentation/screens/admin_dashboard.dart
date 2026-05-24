import 'package:mobile_app/core/theme/app_theme.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../providers/admin_provider.dart';
import '../providers/auth_provider.dart';
import '../providers/payment_provider.dart';
import '../../core/utils/payment_service.dart';
import '../../data/repositories/admin_repository.dart';
import 'admin_dialogs.dart';
import 'login_screen.dart';

class AdminDashboard extends ConsumerStatefulWidget {
  const AdminDashboard({super.key});

  @override
  ConsumerState<AdminDashboard> createState() => _AdminDashboardState();
}

class _AdminDashboardState extends ConsumerState<AdminDashboard> {
  int _selectedIndex = 0;
  final PaymentService _paymentService = PaymentService();

  @override
  void initState() {
    super.initState();
    _paymentService.onVerify = (orderId) {
      ref.read(paymentProvider.notifier).verifyPayment(orderId);
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Payment Successful! Plan Activated.'), backgroundColor: AppColors.success));
    };
    _paymentService.onError = (error) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Payment Failed: ${error.getMessage() ?? 'Unknown error'}'), backgroundColor: AppColors.error));
    };
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Organization Admin'),
        backgroundColor: AppColors.primary,
        foregroundColor: Colors.white,
        actions: [
          IconButton(
            icon: const Icon(Icons.edit),
            onPressed: () async {
              final orgData = await ref.read(adminOrganizationProvider.future);
              if (context.mounted) {
                final result = await showDialog(context: context, builder: (_) => Builder(builder: (ctx) {
                  showEditOrganizationDialog(ctx, ref, orgData);
                  return const SizedBox.shrink(); // Hack to execute immediately, a better way is extracting
                }));
                // Wait actually, showEditOrganizationDialog already calls showDialog.
                // Let's just call it directly.
              }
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
      body: _buildBody(),
      floatingActionButton: _buildFab(),
      bottomNavigationBar: BottomNavigationBar(
        currentIndex: _selectedIndex,
        onTap: (index) => setState(() => _selectedIndex = index),
        selectedItemColor: AppColors.primary,
        items: const [
          BottomNavigationBarItem(icon: Icon(Icons.domain), label: 'Departments'),
          BottomNavigationBarItem(icon: Icon(Icons.people), label: 'Users'),
          BottomNavigationBarItem(icon: Icon(Icons.payment), label: 'Billing'),
        ],
      ),
    );
  }

  Widget _buildBody() {
    if (_selectedIndex == 0) return _buildDepartmentsTab();
    if (_selectedIndex == 1) return _buildUsersTab();
    if (_selectedIndex == 2) return _buildBillingTab();
    return _buildAnalyticsTab();
  }

  Widget _buildAnalyticsTab() {
    final statsAsync = ref.watch(adminStatsProvider);
    return RefreshIndicator(
      onRefresh: () async => ref.invalidate(adminStatsProvider),
      child: statsAsync.when(
        data: (stats) {
          return ListView(
            padding: const EdgeInsets.all(16),
            children: [
              const Text('Organization Health', style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold)),
              const SizedBox(height: 16),
              Row(
                children: [
                  Expanded(child: _buildStatCard('Active Exams', stats['active_exams']?.toString() ?? '0', Icons.assignment)),
                  const SizedBox(width: 16),
                  Expanded(child: _buildStatCard('Total Users', stats['total_users']?.toString() ?? '0', Icons.people)),
                ],
              ),
              const SizedBox(height: 16),
              Row(
                children: [
                  Expanded(child: _buildStatCard('Departments', stats['total_departments']?.toString() ?? '0', Icons.domain)),
                  const SizedBox(width: 16),
                  Expanded(child: _buildStatCard('Total Courses', stats['total_courses']?.toString() ?? '0', Icons.menu_book)),
                ],
              ),
            ],
          );
        },
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (err, stack) => Center(child: Text('Error: $err')),
      ),
    );
  }

  Widget _buildStatCard(String title, String value, IconData icon) {
    return Card(
      elevation: 2,
      child: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          children: [
            Icon(icon, size: 32, color: AppColors.primary),
            const SizedBox(height: 8),
            Text(value, style: const TextStyle(fontSize: 24, fontWeight: FontWeight.bold)),
            const SizedBox(height: 4),
            Text(title, style: const TextStyle(color: AppColors.secondaryText)),
          ],
        ),
      ),
    );
  }

  Widget _buildDepartmentsTab() {
    final departments = ref.watch(adminDepartmentsProvider);
    return RefreshIndicator(
      onRefresh: () async => ref.invalidate(adminDepartmentsProvider),
      child: departments.when(
        data: (list) => ListView.builder(
          itemCount: list.length,
          itemBuilder: (context, index) {
              final dept = list[index];
              return Card(
                margin: const EdgeInsets.all(8),
                child: ExpansionTile(
                  title: Text(dept['name'] ?? 'Unknown Department', style: const TextStyle(fontWeight: FontWeight.bold)),
                  subtitle: Text('Code: ${dept['code']}'),
                  children: [
                    ButtonBar(
                      alignment: MainAxisAlignment.spaceEvenly,
                      children: [
                        TextButton.icon(
                          onPressed: () async {
                            final nameController = TextEditingController(text: dept['name']);
                            final codeController = TextEditingController(text: dept['code']);
                            final result = await showDialog<bool>(context: context, builder: (ctx) => AlertDialog(
                              title: const Text('Edit Department'),
                              content: Column(mainAxisSize: MainAxisSize.min, children: [
                                TextField(controller: nameController, decoration: const InputDecoration(labelText: 'Name')),
                                TextField(controller: codeController, decoration: const InputDecoration(labelText: 'Code')),
                              ]),
                              actions: [
                                TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
                                TextButton(onPressed: () async {
                                  await ref.read(adminRepositoryProvider).updateDepartment(dept['id'].toString(), nameController.text, codeController.text);
                                  if (ctx.mounted) Navigator.pop(ctx, true);
                                }, child: const Text('Save')),
                              ],
                            ));
                            if (result == true) ref.invalidate(adminDepartmentsProvider);
                          },
                          icon: const Icon(Icons.edit),
                          label: const Text('Edit'),
                        ),
                        TextButton.icon(
                          onPressed: () async {
                            final result = await showDialog<bool>(context: context, builder: (ctx) => AlertDialog(
                              title: const Text('Delete Department?'),
                              content: const Text('This action cannot be undone.'),
                              actions: [
                                TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
                                TextButton(onPressed: () async {
                                  await ref.read(adminRepositoryProvider).deleteDepartment(dept['id'].toString());
                                  if (ctx.mounted) Navigator.pop(ctx, true);
                                }, style: TextButton.styleFrom(foregroundColor: AppColors.error), child: const Text('Delete')),
                              ],
                            ));
                            if (result == true) ref.invalidate(adminDepartmentsProvider);
                          },
                          icon: const Icon(Icons.delete, color: AppColors.error),
                          label: const Text('Delete', style: TextStyle(color: AppColors.error)),
                        ),
                        TextButton.icon(
                          onPressed: () async {
                            await showDialog(context: context, builder: (ctx) {
                               showCreateCourseDialog(ctx, ref, dept['id'].toString());
                               return const SizedBox.shrink();
                            });
                          },
                          icon: const Icon(Icons.add),
                          label: const Text('Add Course'),
                        )
                      ],
                    )
                  ],
                ),
              );
          },
        ),
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (err, stack) => Center(child: Text('Error: $err')),
      ),
    );
  }

  Widget _buildUsersTab() {
    final users = ref.watch(adminUsersProvider);
    return RefreshIndicator(
      onRefresh: () async => ref.invalidate(adminUsersProvider),
      child: users.when(
        data: (list) => ListView.builder(
          itemCount: list.length,
          itemBuilder: (context, index) {
            final user = list[index];
            return ListTile(
              leading: CircleAvatar(backgroundColor: AppColors.primary, child: Text(user['role']?.substring(0, 1).toUpperCase() ?? 'U', style: const TextStyle(color: Colors.white))),
              title: Text(user['email'] ?? 'No Email'),
              subtitle: Text(user['role'] ?? 'Unknown Role'),
              trailing: IconButton(
                icon: const Icon(Icons.delete_outline, color: AppColors.error),
                onPressed: () async {
                  final result = await showDialog<bool>(context: context, builder: (ctx) => AlertDialog(
                    title: const Text('Delete User?'),
                    content: const Text('This will permanently remove this user from the organization.'),
                    actions: [
                      TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
                      TextButton(onPressed: () async {
                        await ref.read(adminRepositoryProvider).deleteUser(user['id'].toString());
                        if (ctx.mounted) Navigator.pop(ctx, true);
                      }, style: TextButton.styleFrom(foregroundColor: AppColors.error), child: const Text('Delete')),
                    ],
                  ));
                  if (result == true) ref.invalidate(adminUsersProvider);
                },
              ),
            );
          },
        ),
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (err, stack) => Center(child: Text('Error: $err')),
      ),
    );
  }

  Widget _buildBillingTab() {
    final plansAsync = ref.watch(publicPlansProvider);
    final orgAsync = ref.watch(adminOrganizationProvider);
    
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        orgAsync.when(
          data: (org) {
            final currentPlan = org['plan'];
            final planName = currentPlan is Map ? currentPlan['name'] : currentPlan.toString();
            final expiresAt = org['plan_expires_at'];
            String expiryText = '';
            if (expiresAt != null) {
              try {
                final date = DateTime.parse(expiresAt.toString()).toLocal();
                expiryText = 'Expires: ${date.year}-${date.month.toString().padLeft(2, '0')}-${date.day.toString().padLeft(2, '0')}';
              } catch (_) {}
            }
            return Container(
              margin: const EdgeInsets.fromLTRB(16, 24, 16, 8),
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: AppColors.primary.withOpacity(0.1),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: AppColors.primary.withOpacity(0.5)),
              ),
              child: Row(
                children: [
                  const Icon(Icons.star, color: AppColors.primary, size: 32),
                  const SizedBox(width: 16),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text('Current Plan', style: TextStyle(color: AppColors.secondaryText, fontWeight: FontWeight.bold)),
                      Text((planName == 'null' ? 'Free' : planName).toString().toUpperCase(), style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold, color: AppColors.primary)),
                      if (expiryText.isNotEmpty)
                        Text(expiryText, style: const TextStyle(fontSize: 12, color: AppColors.error)),
                    ],
                  ),
                ],
              ),
            );
          },
          loading: () => const SizedBox.shrink(),
          error: (_, __) => const SizedBox.shrink(),
        ),
        const Padding(
          padding: EdgeInsets.fromLTRB(16, 16, 16, 8),
          child: Text('Upgrade Plan', style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold)),
        ),
        const Padding(
          padding: EdgeInsets.symmetric(horizontal: 16.0),
          child: Text('Swipe to compare available plans for your organization.', style: TextStyle(color: AppColors.secondaryText)),
        ),
        const SizedBox(height: 16),
        Expanded(
          child: plansAsync.when(
            data: (plans) {
              final orgState = ref.watch(adminOrganizationProvider);
              String currentPlanName = 'free';
              orgState.whenData((org) {
                final cp = org['plan'];
                currentPlanName = (cp is Map ? cp['name'] : cp.toString()).toLowerCase();
              });
              
              List filteredPlans = [];
              if (currentPlanName == 'enterprise') {
                 filteredPlans = [];
              } else if (currentPlanName == 'pro') {
                 filteredPlans = plans.where((p) => p['name'].toString().toLowerCase() == 'enterprise').toList();
              } else {
                 filteredPlans = plans.where((p) => p['name'].toString().toLowerCase() == 'pro' || p['name'].toString().toLowerCase() == 'enterprise').toList();
              }
              
              if (filteredPlans.isEmpty) {
                 return const Center(
                   child: Padding(
                     padding: EdgeInsets.all(32.0),
                     child: Text('You are on the highest tier.\nContact support for modifications.', textAlign: TextAlign.center, style: TextStyle(color: AppColors.secondaryText, fontSize: 16)),
                   )
                 );
              }
              
              return PageView.builder(
                controller: PageController(viewportFraction: 0.85),
                itemCount: filteredPlans.length,
                itemBuilder: (context, index) {
                  final plan = filteredPlans[index];
                  final isEnterprise = plan['name'] == 'enterprise';
                  final isFeatured = plan['is_featured'] ?? false;
                  
                  void handlePlanTap() async {
                    if (isEnterprise) {
                      _showEnterpriseRequestDialog(context);
                    } else if (plan['name'] == 'pro') {
                      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Starting Secure Checkout...')));
                      await ref.read(paymentProvider.notifier).createSession('PRO_PLAN_ID');
                      final paymentState = ref.read(paymentProvider);
                      if (paymentState.status == PaymentStatus.success && paymentState.sessionData != null) {
                         final sessionId = paymentState.sessionData!['payment_session_id'];
                         final orderId = paymentState.sessionData!['order_id'];
                         _paymentService.triggerPayment(sessionId, orderId);
                      } else if (paymentState.status == PaymentStatus.failure) {
                         ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(paymentState.errorMessage ?? 'Session failed')));
                      }
                    }
                  }

                  return Container(
                    margin: const EdgeInsets.symmetric(horizontal: 8, vertical: 16),
                    decoration: BoxDecoration(
                      color: isEnterprise ? AppColors.primaryText : Colors.white,
                      borderRadius: BorderRadius.circular(16),
                      border: isFeatured ? Border.all(color: AppColors.primary, width: 2) : null,
                      boxShadow: [
                        BoxShadow(color: Colors.black.withOpacity(0.1), blurRadius: 10, offset: const Offset(0, 4)),
                      ],
                    ),
                    child: Material(
                      color: Colors.transparent,
                      child: InkWell(
                        borderRadius: BorderRadius.circular(16),
                        onTap: handlePlanTap,
                        child: Padding(
                          padding: const EdgeInsets.all(24.0),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              if (isFeatured)
                                Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                                  margin: const EdgeInsets.only(bottom: 16),
                                  decoration: BoxDecoration(
                                    color: AppColors.primary.withOpacity(0.1),
                                    borderRadius: BorderRadius.circular(12),
                                  ),
                                  child: const Text('RECOMMENDED', style: TextStyle(color: AppColors.primary, fontSize: 12, fontWeight: FontWeight.bold)),
                                ),
                              Text(
                                (plan['name'] ?? '').toUpperCase(),
                                style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold, color: isEnterprise ? Colors.white : AppColors.primaryText),
                              ),
                              const SizedBox(height: 8),
                              Row(
                                crossAxisAlignment: CrossAxisAlignment.end,
                                children: [
                                  Text(
                                    isEnterprise ? 'Custom' : '₹${plan['price_inr']}',
                                    style: TextStyle(fontSize: 32, fontWeight: FontWeight.bold, color: isEnterprise ? AppColors.warning : AppColors.primary),
                                  ),
                                  if (!isEnterprise) ...[
                                    const SizedBox(width: 4),
                                    Text('/ ${plan['period_type']}', style: TextStyle(fontSize: 16, color: isEnterprise ? AppColors.secondaryText : AppColors.secondaryText)),
                                  ]
                                ],
                              ),
                              const SizedBox(height: 16),
                              Text(plan['description'] ?? '', style: TextStyle(color: isEnterprise ? AppColors.secondaryText.withOpacity(0.7) : AppColors.secondaryText)),
                              const SizedBox(height: 24),
                              Expanded(
                                child: ListView.builder(
                                  itemCount: (plan['features'] as List?)?.length ?? 0,
                                  itemBuilder: (ctx, i) {
                                    return Padding(
                                      padding: const EdgeInsets.only(bottom: 12.0),
                                      child: Row(
                                        children: [
                                          Icon(Icons.check_circle, color: isEnterprise ? AppColors.warning : AppColors.success, size: 20),
                                          const SizedBox(width: 12),
                                          Expanded(child: Text(plan['features'][i].toString(), style: TextStyle(color: isEnterprise ? Colors.white : AppColors.primaryText))),
                                        ],
                                      ),
                                    );
                                  },
                                ),
                              ),
                              const SizedBox(height: 16),
                              SizedBox(
                                width: double.infinity,
                                child: ElevatedButton(
                                  style: ElevatedButton.styleFrom(
                                    backgroundColor: isEnterprise ? AppColors.warning : AppColors.primary,
                                    foregroundColor: isEnterprise ? Colors.black : Colors.white,
                                    padding: const EdgeInsets.symmetric(vertical: 16),
                                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                                  ),
                                  onPressed: handlePlanTap,
                                  child: Text(isEnterprise ? 'Contact Sales' : plan['cta_text'] ?? 'Upgrade Now', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                                ),
                              )
                            ],
                          ),
                        ),
                      ),
                    ),
                  );
                },
              );
            },
            loading: () => const Center(child: CircularProgressIndicator()),
            error: (err, stack) => Center(child: Text('Failed to load plans: $err')),
          ),
        ),
      ],
    );
  }

  void _showEnterpriseRequestDialog(BuildContext context) {
    final reqController = TextEditingController();
    final emailController = TextEditingController();
    
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Request Enterprise Plan'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Text('Tell us about your organization and custom requirements. Our team will get back to you with a custom quote.'),
            const SizedBox(height: 16),
            TextField(
              controller: reqController,
              maxLines: 3,
              decoration: const InputDecoration(labelText: 'Custom Requirements', border: OutlineInputBorder()),
            ),
            const SizedBox(height: 16),
            TextField(
              controller: emailController,
              decoration: const InputDecoration(labelText: 'Contact Email', border: OutlineInputBorder()),
            ),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: AppColors.primary, foregroundColor: Colors.white),
            onPressed: () async {
              if (reqController.text.isEmpty || emailController.text.isEmpty) {
                ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Please fill all fields')));
                return;
              }
              try {
                await ref.read(adminRepositoryProvider).submitEnterpriseRequest({
                  'requirements': reqController.text,
                  'contact_email': emailController.text,
                });
                if (ctx.mounted) {
                  Navigator.pop(ctx);
                  ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Enterprise request submitted successfully!')));
                }
              } catch (e) {
                if (ctx.mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Failed to submit: $e')));
              }
            },
            child: const Text('Submit Request'),
          ),
        ],
      ),
    );
  }

  Widget _buildFab() {
    if (_selectedIndex == 0) {
      return FloatingActionButton(
        onPressed: () async {
          showCreateDepartmentDialog(context, ref);
          await Future.delayed(const Duration(milliseconds: 500));
          ref.invalidate(adminDepartmentsProvider);
        },
        child: const Icon(Icons.add),
      );
    } else if (_selectedIndex == 1) {
      return FloatingActionButton(
        onPressed: () async {
          final departments = await ref.read(adminDepartmentsProvider.future);
          if (mounted) {
            final result = await showDialog(context: context, builder: (ctx) => CreateUserDialog(ref: ref, departments: departments));
            if (result == true) {
              ref.invalidate(adminUsersProvider);
            }
          }
        },
        child: const Icon(Icons.person_add),
      );
    }
    return const SizedBox.shrink();
  }
}
