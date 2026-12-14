import {StatusBar} from 'expo-status-bar';
import {useState} from 'react';
import {Button, ScrollView, StyleSheet, Text, TextInput, View} from 'react-native';
import {MOCK_ENDPOINT, runTurn, type TurnResult} from './run-turn';

// On an Android emulator, the host machine is 10.0.2.2, not localhost: set EXPO_PUBLIC_CONVERSE_ENDPOINT.
const DEFAULT_ENDPOINT = process.env.EXPO_PUBLIC_CONVERSE_ENDPOINT ?? MOCK_ENDPOINT;

export function App() {
  const [prompt, setPrompt] = useState('water sports');
  const [result, setResult] = useState<TurnResult>();
  const [running, setRunning] = useState(false);

  const run = async () => {
    setRunning(true);
    setResult(undefined);
    try {
      setResult(await runTurn({endpoint: DEFAULT_ENDPOINT, prompt, onUpdate: setResult}));
    } catch (error) {
      setResult({status: 'error', text: '', a2uiMessageCount: 0, error: String(error)});
    } finally {
      setRunning(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Converse on React Native</Text>
      <Text nativeID="prompt-label">Prompt</Text>
      <TextInput
        style={styles.input}
        value={prompt}
        onChangeText={setPrompt}
        autoCapitalize="none"
        accessibilityLabel="Prompt"
        accessibilityLabelledBy="prompt-label"
      />
      <Button title={running ? 'Streaming…' : 'Run one turn'} onPress={run} disabled={running} />
      {result && (
        <ScrollView style={styles.result}>
          <Text testID="turn-status">Status: {result.status}</Text>
          <Text testID="a2ui-count">A2UI messages: {result.a2uiMessageCount}</Text>
          {result.error && <Text style={styles.error}>{result.error}</Text>}
          <Text testID="agent-text">{result.text}</Text>
        </ScrollView>
      )}
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, padding: 24, paddingTop: 64, gap: 12},
  title: {fontSize: 20, fontWeight: '600'},
  input: {borderWidth: 1, borderColor: '#999', borderRadius: 6, padding: 8},
  result: {flex: 1},
  error: {color: '#b00020'},
});
