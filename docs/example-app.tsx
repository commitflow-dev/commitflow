import { CommitFlow } from '@commitflow/react';
import '@commitflow/react/style.css';
import data from './stats.json';

function App() {
  return (
    <div style={{ padding: '40px', maxWidth: '1200px', margin: '0 auto' }}>
      <h1>Commit Flow</h1>
      <CommitFlow data={data} theme="light" />
    </div>
  );
}

export default App;
