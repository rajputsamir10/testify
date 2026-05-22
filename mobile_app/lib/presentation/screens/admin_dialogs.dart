import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../data/repositories/admin_repository.dart';

void showEditOrganizationDialog(BuildContext context, WidgetRef ref, Map<String, dynamic> orgData) {
  final nameCtrl = TextEditingController(text: orgData['name']);
  final subdomainCtrl = TextEditingController(text: orgData['subdomain']);
  final emailCtrl = TextEditingController(text: orgData['contact_email']);

  showDialog(
    context: context,
    builder: (context) => AlertDialog(
      title: const Text('Edit Organization Profile'),
      content: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: 'Organization Name')),
            const SizedBox(height: 12),
            TextField(controller: subdomainCtrl, decoration: const InputDecoration(labelText: 'Subdomain')),
            const SizedBox(height: 12),
            TextField(controller: emailCtrl, decoration: const InputDecoration(labelText: 'Contact Email')),
          ],
        ),
      ),
      actions: [
        TextButton(onPressed: () => Navigator.pop(context), child: const Text('Cancel')),
        ElevatedButton(
          onPressed: () async {
            try {
              await ref.read(adminRepositoryProvider).updateOrganization({
                'name': nameCtrl.text,
                'subdomain': subdomainCtrl.text,
                'contact_email': emailCtrl.text,
              });
              if (context.mounted) {
                Navigator.pop(context, true);
                ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Profile Updated!')));
              }
            } catch (e) {
              if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Failed: $e')));
            }
          },
          child: const Text('Save'),
        ),
      ],
    ),
  );
}

void showCreateDepartmentDialog(BuildContext context, WidgetRef ref) {
  final nameCtrl = TextEditingController();
  final codeCtrl = TextEditingController();

  showDialog(
    context: context,
    builder: (context) => AlertDialog(
      title: const Text('Create Department'),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: 'Department Name')),
          const SizedBox(height: 12),
          TextField(controller: codeCtrl, decoration: const InputDecoration(labelText: 'Department Code (e.g. CS)')),
        ],
      ),
      actions: [
        TextButton(onPressed: () => Navigator.pop(context), child: const Text('Cancel')),
        ElevatedButton(
          onPressed: () async {
            try {
              await ref.read(adminRepositoryProvider).createDepartment({
                'name': nameCtrl.text,
                'code': codeCtrl.text,
              });
              if (context.mounted) Navigator.pop(context, true);
            } catch (e) {
              if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Failed: $e')));
            }
          },
          child: const Text('Create'),
        ),
      ],
    ),
  );
}

void showCreateCourseDialog(BuildContext context, WidgetRef ref, String departmentId) {
  final nameCtrl = TextEditingController();
  final codeCtrl = TextEditingController();

  showDialog(
    context: context,
    builder: (context) => AlertDialog(
      title: const Text('Add Course'),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: 'Course Name')),
          const SizedBox(height: 12),
          TextField(controller: codeCtrl, decoration: const InputDecoration(labelText: 'Course Code (e.g. CS101)')),
        ],
      ),
      actions: [
        TextButton(onPressed: () => Navigator.pop(context), child: const Text('Cancel')),
        ElevatedButton(
          onPressed: () async {
            try {
              await ref.read(adminRepositoryProvider).createCourse({
                'department': departmentId,
                'name': nameCtrl.text,
                'code': codeCtrl.text,
              });
              if (context.mounted) Navigator.pop(context, true);
            } catch (e) {
              if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Failed: $e')));
            }
          },
          child: const Text('Create'),
        ),
      ],
    ),
  );
}

class CreateUserDialog extends StatefulWidget {
  final WidgetRef ref;
  final List<dynamic> departments;
  const CreateUserDialog({super.key, required this.ref, required this.departments});

  @override
  State<CreateUserDialog> createState() => _CreateUserDialogState();
}

class _CreateUserDialogState extends State<CreateUserDialog> {
  String _selectedRole = 'student';
  String? _selectedDepartment;
  final _nameCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _passwordCtrl = TextEditingController();
  final _idCtrl = TextEditingController(); // Maps to teacher_id or roll_number

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: const Text('Onboard New User'),
      content: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            DropdownButtonFormField<String>(
              value: _selectedRole,
              decoration: const InputDecoration(labelText: 'Role'),
              items: const [
                DropdownMenuItem(value: 'student', child: Text('Student')),
                DropdownMenuItem(value: 'teacher', child: Text('Teacher')),
                DropdownMenuItem(value: 'admin', child: Text('Organization Admin')),
              ],
              onChanged: (val) => setState(() => _selectedRole = val!),
            ),
            const SizedBox(height: 12),
            TextField(controller: _nameCtrl, decoration: const InputDecoration(labelText: 'Full Name')),
            const SizedBox(height: 12),
            TextField(controller: _emailCtrl, decoration: const InputDecoration(labelText: 'Email Address'), keyboardType: TextInputType.emailAddress),
            const SizedBox(height: 12),
            TextField(controller: _passwordCtrl, decoration: const InputDecoration(labelText: 'Password'), obscureText: true),
            const SizedBox(height: 12),
            if (_selectedRole != 'admin') ...[
              DropdownButtonFormField<String>(
                value: _selectedDepartment,
                decoration: const InputDecoration(labelText: 'Department'),
                items: widget.departments.map((d) => DropdownMenuItem(value: d['id'].toString(), child: Text(d['name']))).toList(),
                onChanged: (val) => setState(() => _selectedDepartment = val),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: _idCtrl,
                decoration: InputDecoration(labelText: _selectedRole == 'student' ? 'Roll Number' : 'Teacher ID'),
              ),
            ]
          ],
        ),
      ),
      actions: [
        TextButton(onPressed: () => Navigator.pop(context), child: const Text('Cancel')),
        ElevatedButton(
          onPressed: () async {
            final data = {
              'role': _selectedRole,
              'full_name': _nameCtrl.text,
              'email': _emailCtrl.text,
              'password': _passwordCtrl.text,
            };
            if (_selectedRole != 'admin') {
              if (_selectedDepartment == null) {
                ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Please select a department.')));
                return;
              }
              data['department_id'] = _selectedDepartment!;
              if (_selectedRole == 'student') {
                data['roll_number'] = _idCtrl.text;
              } else {
                data['teacher_id'] = _idCtrl.text;
              }
            }

            try {
              await widget.ref.read(adminRepositoryProvider).createUser(data);
              if (context.mounted) Navigator.pop(context, true);
            } catch (e) {
              if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Failed: $e')));
            }
          },
          child: const Text('Onboard User'),
        ),
      ],
    );
  }
}
