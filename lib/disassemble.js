const { OpCodes } = require('./opcodes');

function disassemble(bytecode) {
  const buffer = Buffer.from(bytecode, 'hex');
  const disassembled = [];
  for (let i = 0; i < buffer.length; i++) {
    const byte = buffer[i];
    const opcode = OpCodes[byte];
    const op = {
      offset: i,
      opcode,
      input: null
    };
    disassembled.push(op);
    if (opcode === null) {
      op.input = Buffer.from(byte.toString(16).padStart(2, '0'), 'hex');
      continue;
    }
    if (opcode.startsWith('PUSH')) {
      const n = parseInt(opcode.replace('PUSH', ''));
      op.input = buffer.slice(i + 1, i + 1 + n);
      i += n;
    }
    if (opcode === 'INVALID') {
      continue;
    }
  }

  return disassembled;
}

module.exports = {
  disassemble
};
