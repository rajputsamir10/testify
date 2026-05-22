import 'dart:io';
import 'package:pdf/widgets.dart' as pw;
import 'package:excel/excel.dart';
import 'package:path_provider/path_provider.dart';
import 'package:open_filex/open_filex.dart';

class ExportService {
  static Future<void> exportToPdf(String title, List<Map<String, dynamic>> data) async {
    final pdf = pw.Document();

    pdf.addPage(
      pw.Page(
        build: (pw.Context context) {
          return pw.Column(
            crossAxisAlignment: pw.CrossAxisAlignment.start,
            children: [
              pw.Text(title, style: pw.TextStyle(fontSize: 24, fontWeight: pw.FontWeight.bold)),
              pw.SizedBox(height: 20),
              pw.Table.fromTextArray(
                context: context,
                data: <List<String>>[
                  <String>['Student', 'Score', 'Status'],
                  ...data.map((item) => [
                        item['name'].toString(),
                        item['score'].toString(),
                        item['status'].toString(),
                      ]),
                ],
              ),
            ],
          );
        },
      ),
    );

    final output = await getTemporaryDirectory();
    final file = File('${output.path}/$title.pdf');
    await file.writeAsBytes(await pdf.save());
    
    await OpenFilex.open(file.path);
  }

  static Future<void> exportToExcel(String title, List<Map<String, dynamic>> data) async {
    var excel = Excel.createExcel();
    Sheet sheetObject = excel['Sheet1'];

    sheetObject.appendRow([
      TextCellValue('Student'),
      TextCellValue('Score'),
      TextCellValue('Status'),
    ]);

    for (var item in data) {
      sheetObject.appendRow([
        TextCellValue(item['name'].toString()),
        TextCellValue(item['score'].toString()),
        TextCellValue(item['status'].toString()),
      ]);
    }

    final output = await getTemporaryDirectory();
    final file = File('${output.path}/$title.xlsx');
    final fileBytes = excel.save();
    
    if (fileBytes != null) {
      await file.writeAsBytes(fileBytes);
      await OpenFilex.open(file.path);
    }
  }
}
