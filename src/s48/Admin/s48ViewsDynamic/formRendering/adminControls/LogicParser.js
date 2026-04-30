function tokenize(expression) {
  const cleanExpression = expression.replace(/\s+/g, '');
  console.log(cleanExpression);
  const regex = /\s*(if|else|\{|\}|\(|\)|===|!==|>=|<=|\|\||&&|[0-9]*\.?[0-9]+|[a-zA-Z_][a-zA-Z0-9_]*\.?[a-zA-Z0-9_]*|[+\-*/<>])\s*/g;
  let tokens = [];
  let match;

  while ((match = regex.exec(cleanExpression)) !== null) {
    tokens.push(match[1]);
  }

  return tokens;
}



function parse(tokens) {
  let position = 0;

  function peek() {
    return tokens[position];
  }

  function consume(token) {
    if (peek() === token) {
      position++;
    } else {
      throw new Error(`Expected ${token} but found ${peek()}`);
    }
  }

  function isVariable(token) {
    // Adjusted regex to account for variables with dots
    return /^[a-zA-Z_][a-zA-Z0-9_]*(\.[a-zA-Z0-9_]+)*$/.test(token);
  }

  function parsePrimary() {
    const token = peek();

    if (!isNaN(parseFloat(token))) {
      consume(token);
      return { type: 'number', value: parseFloat(token) };
    } else if (token === '(') {
      consume('(');
      const expr = parseExpression();
      consume(')');
      return expr;
    } else if (isVariable(token)) {
      consume(token);
      return { type: 'variable', name: token };
    }

    throw new Error(`Unknown token: ${token}`);
  }

  function parseIf() {
    consume('if');
    consume('(');
    const condition = parseExpression();
    consume(')');

    // Handle the 'if' block
    consume('{');
    let consequent = parseBlock();
    consume('}');

    let alternate = null;
    if (peek() === 'else') {
      consume('else');
      if (peek() === '{') {
        // Handle the 'else' block
        consume('{');
        alternate = parseBlock();
        consume('}');
      } else if (peek() === 'if') {
        // Handle 'else if' scenario
        alternate = parseIf();
      }
    }

    return { type: 'if', condition, consequent, alternate };
  }

  function parseBlock() {
    let block = [];
    while (peek() !== '}' && position < tokens.length) {
      if (peek() === 'if') {
        block.push(parseIf());
      } else {
        block.push(parseExpression());
      }
    }
    return block.length === 1 ? block[0] : block;
  }


  function parseExpression() {

    function parseComparison() {
      let expr = parseTerm();

      while (["<", "<=", ">", ">=", "===", "!=="].includes(peek())) {
        const operator = peek();
        consume(operator);
        const right = parseTerm();
        expr = { type: 'binary', operator, left: expr, right };
      }

      return expr;
    }

    function parseTerm() {
      let expr = parseFactor();

      while (["+", "-"].includes(peek())) {
        const operator = peek();
        consume(operator);
        const right = parseFactor();
        expr = { type: 'binary', operator, left: expr, right };
      }

      return expr;
    }

    function parseFactor() {
      let expr = parsePrimary();

      while (["*", "/"].includes(peek())) {
        const operator = peek();
        consume(operator);
        const right = parsePrimary();
        expr = { type: 'binary', operator, left: expr, right };
      }

      return expr;
    }

    function parseLogic() {
      let expr = parseComparison();

      while (["&&", "||"].includes(peek())) {
        const operator = peek();
        consume(operator);
        const right = parseComparison();
        expr = { type: 'binary', operator, left: expr, right };
      }

      return expr;
    }

    return parseLogic();
  }


  // Handling the start of if-else structure
  if (peek() === 'if') {
    return parseIf();
  } else {
    return parseExpression();
  }
}


//const expression = "if (formData.value0) {if (formData.value5 !== 2) {(((formData.value1 + formData.value2) / formData.value3) * 4) / 5} else {0} } else {formValue.defeultValue}";

const expression = `
if (fomrData.ggg === 0)
{
if (formData.value5 !== 2)
{(((formData.value1 + formData.value2) / formData.value3) * 4) / 5}
else
{0}
} else {
  formData.tttt
}`;
const tokens = tokenize(expression);
console.log(tokens)
const ast = parse(tokens);
console.log(ast);

function convertToJSONLogic(node) {
  if (!node) return null; // Add this check to handle null nodes
  switch (node.type) {
    case 'number':
      return node.value;
    case 'variable':
      return { "var": node.name };
    case 'binary':
      const operatorMap = {
        '+': '+',
        '-': '-',
        '*': '*',
        '/': '/',
        '===': '==',  // JSON Logic uses '==' for equality
        '!==': '!=',
        '&&': 'and',
        '||': 'or',
        '>': '>',
        '<': '<',
        '>=': '>=',
        '<=': '<='
      };
      return {
        [operatorMap[node.operator]]: [
          convertToJSONLogic(node.left),
          convertToJSONLogic(node.right)
        ]
      };
    case 'if':
      return {
        "if": [
          convertToJSONLogic(node.condition),
          convertToJSONLogic(node.consequent),
          convertToJSONLogic(node.alternate)
        ]
      };
    default:
      throw new Error(`Unknown node type: ${node.type}`);
  }
}



// Convert the AST to JSON Logic
const jsonLogic = convertToJSONLogic(ast);
console.log(JSON.stringify(jsonLogic));
