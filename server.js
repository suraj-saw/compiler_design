const express = require('express');
const path = require('path');
const app = express();

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const { lexicalAnalyzer } = require('./src/lexer');
const { syntaxAnalyzer } = require('./src/parser');
const { semanticAnalyzer } = require('./src/semantic');
const { intermediateCodeGenerator } = require('./src/icg');

app.post('/analyze', (req, res) => {
  const { code, language } = req.body;
  if (!code || !language) return res.status(400).json({ error: 'Code and language required' });

  try {
    const lexResult = lexicalAnalyzer(code, language);
    const parseResult = syntaxAnalyzer(lexResult.tokens, language);
    const semResult = semanticAnalyzer(lexResult.tokens, parseResult.ast, language);
    const icgResult = intermediateCodeGenerator(parseResult.ast, semResult, language);

    res.json({ lexResult, parseResult, semResult, icgResult });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const DEFAULT_PORT = Number.parseInt(process.env.PORT || '3000', 10);
const MAX_PORT_ATTEMPTS = 10;

function startServer(port, attemptsLeft) {
  const server = app.listen(port, () => {
    console.log(`Compiler Visualizer running at http://localhost:${port}`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE' && attemptsLeft > 0) {
      console.warn(`Port ${port} is in use. Retrying on ${port + 1}...`);
      startServer(port + 1, attemptsLeft - 1);
      return;
    }

    console.error(err.message);
    process.exit(1);
  });
}

startServer(DEFAULT_PORT, MAX_PORT_ATTEMPTS);
