import { OpCodes } from "./opcodes.js";

export function disassemble(bytecode) {
  const buffer = Buffer.from(bytecode, "hex");
  const disassembled = [];
  for (let i = 0; i < buffer.length; i++) {
    const byte = buffer[i];
    const opcode = OpCodes[byte];
    const op = {
      offset: i,
      opcode,
      input: null,
    };
    disassembled.push(op);
    if (opcode === null || opcode === "INVALID") {
      op.opcode = "INVALID";
      op.input = buffer.slice(i);
      break;
    }
    if (opcode.startsWith("PUSH")) {
      const n = parseInt(opcode.replace("PUSH", ""));
      op.input = buffer.slice(i + 1, i + 1 + n);
      if (op.input.length !== n) {
        throw new Error(
          `Wrong amoung of bytes for PUSH operation at offset ${i}`,
        );
      }
      i += n;
    }
  }

  return disassembled;
}
