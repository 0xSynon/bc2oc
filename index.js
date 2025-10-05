#!/usr/bin/env node

import { fileURLToPath, pathToFileURL } from "url";
import { realpathSync, readFileSync } from "fs";
import { dirname, resolve } from "path";

import { disassemble } from "./lib/disassemble.js";
import { format } from "./lib/format.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(
  readFileSync(resolve(__dirname, "package.json"), "utf8"),
);

function displayHelp() {
  console.log("Usage:");
  console.log(
    " cat bytecode | bc2oc [options]                # Convert bytecode to opcodes",
  );
  console.log(
    " bc2oc -r|--rpc-url <rpc-url> <address>        # Disassemble a deployed contract",
  );
  console.log(
    " bc2oc -v|--version                            # Display version",
  );
  console.log(
    " bc2oc [-h|--help]                             # Display this help message",
  );
  console.log("");
  console.log("Options:");
  console.log(
    "  --strip-init           Convert initialization code to runtime",
  );
  console.log("");
}

function displayVersion() {
  console.log(`bc2oc: version ${pkg.version}`);
  console.log(`Author: 0xSynon`);
}

function displayOpcodes(bytecode) {
  const disassembled = disassemble(bytecode);
  console.log(format(disassembled));
}

async function main() {
  const args = Array.from(process.argv.slice(2));

  if (process.stdin.isTTY) {
    if (args.includes("-v") || args.includes("--version")) {
      displayVersion();
      process.exit(0);
    }
    if (args.includes("-h") || args.includes("--help") || args.length === 0) {
      displayHelp();
      process.exit(1);
    }
    try {
      if (args.includes("-r") || args.includes("--rpc-url")) {
        const flagIndex = args.findIndex(
          (a) => a === "-r" || a === "--rpc-url",
        );
        if (flagIndex < 0) throw new Error("Unreachable");
        const rpcUrl = args[flagIndex + 1];
        if (!rpcUrl)
          throw new Error(`Missing RPC URL after flag ${args[flagIndex]}`);
        let url;
        try {
          url = new URL(rpcUrl);
        } catch {
          throw new Error(`Invalid RPC URL ${rpcUrl}`);
        }
        const address = args[flagIndex + 2];
        if (!address) {
          throw new Error("Missing contract address");
        }
        if (!/^0x[0-9a-fA-F]{40}$/.test(address)) {
          throw new Error(`Invalid address ${address}`);
        }
        const res = await fetch(url, {
          method: "POST",
          headers: {
            "content-type": "application/json",
          },
          body: JSON.stringify({
            id: 1,
            jsonrpc: "2.0",
            method: "eth_getCode",
            params: [address],
          }),
        });
        const out = await res.json();
        if (!out.result) {
          throw new Error(`RPC Call failed`);
        }
        let bytecode = out.result.slice(2);
        if (bytecode.startsWith("ef0100") && bytecode.length === 46) {
          const authorityAddress = "0x" + bytecode.slice(-40);
          console.log("EIP 7702 Authority: ", authorityAddress);
          console.log("");
          const res = await fetch(url, {
            method: "POST",
            headers: {
              "content-type": "application/json",
            },
            body: JSON.stringify({
              id: 1,
              jsonrpc: "2.0",
              method: "eth_getCode",
              params: [authorityAddress],
            }),
          });
          const out = await res.json();
          if (!out.result) {
            throw new Error(`RPC Call failed`);
          }
          bytecode = out.result.slice(2);
        }
        displayOpcodes(bytecode);
        process.exit(0);
      }
    } catch (e) {
      console.log(`Error: ${e.message}`);
      process.exit(1);
    }
  }

  const chunks = [];
  process.stdin.on("readable", () => {
    let chunk;
    while ((chunk = process.stdin.read())) {
      chunks.push(chunk);
    }
  });

  process.stdin.on("end", () => {
    let bytecode = chunks.join("").trim();
    if (bytecode.startsWith("0x")) {
      bytecode = bytecode.slice(2);
    }
    if (args.includes("--strip-init")) {
      const index = bytecode.indexOf("3d393df3");
      if (index === -1) {
        throw new Error("Could not locate initialization");
      }
      bytecode = bytecode.slice(index + 8);
    }
    displayOpcodes(bytecode);
  });
}

const isEntry =
  realpathSync(fileURLToPath(import.meta.url)) ===
  realpathSync(process.argv[1]);

if (isEntry) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}

export { disassemble, format };
