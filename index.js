#!/usr/bin/env node

const { disassemble } = require('./lib/disassemble');
const { format } = require('./lib/format');

function displayHelp() {
  console.log('Usage:');
  console.log('  echo 0x6080604052 | bc2oc                          # Convert bytecode to opcodes');
  console.log('  echo 6080604052 | bc2oc                            # 0x-prefix is optional');
  console.log('  cast code $SOME_CONTRACT_ADDRESS | bc2oc           # Pipe from anything');
  console.log('  bc2oc                                              # Display this help message');
  console.log('');
}

function main() {
  if (process.stdin.isTTY) {
    displayHelp();
    process.exit(0);
  }

  const chunks = [];
  process.stdin.on('readable', () => {
    let chunk;
    while (chunk = process.stdin.read()) {
      chunks.push(chunk);
    }
  });

  process.stdin.on('end', () => {
    let bytecode = chunks.join('').trim();
    if (bytecode.startsWith('0x')) {
      bytecode = bytecode.slice(2);
    }
    const disassembled = disassemble(bytecode);
    console.log(format(disassembled));
  });
}

if (require.main === module) {
  main();
} else {
  module.exports = {
    disassemble,
    format,
  };
}
