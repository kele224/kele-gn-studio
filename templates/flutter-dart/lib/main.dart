// {{APP_NAME}} — {{SIGNATURE}}
import 'package:flutter/material.dart';

void main() => runApp(const KeleGnApp());

class KeleGnApp extends StatelessWidget {
  const KeleGnApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: '{{APP_NAME}}',
      theme: ThemeData.dark(useMaterial3: true).copyWith(
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFF10B981),
          brightness: Brightness.dark,
        ),
      ),
      home: const HomePage(),
    );
  }
}

class HomePage extends StatefulWidget {
  const HomePage({super.key});

  @override
  State<HomePage> createState() => _HomePageState();
}

class _HomePageState extends State<HomePage> {
  int _counter = 0;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('{{APP_NAME}} — {{SIGNATURE}}')),
      body: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text('ID : {{APP_ID}}'),
            const SizedBox(height: 12),
            Text('Compteur : $_counter', style: Theme.of(context).textTheme.headlineSmall),
            const SizedBox(height: 16),
            ElevatedButton(
              onPressed: () => setState(() => _counter++),
              child: const Text('Incrémenter (+1)'),
            ),
          ],
        ),
      ),
    );
  }
}
