import { expect, it } from "vitest";

import { readMsvcTypeName } from "./msvcTypeName.js";

it.each([
  [".?AVCMergeDoc@@", "class", "CMergeDoc"],
  [".?AUValue@Outer@app@@", "struct", "app::Outer::Value"],
  [".?ATStorage@@", "union", "Storage"],
  [".?AVWorker@?A0x6e75fbfc@@", "class", "`anonymous namespace'::Worker"],
  [".?AV?$ctype@D@std@@", "class", "std::ctype<char>"],
  [
    ".?AV?$basic_string@DU?$char_traits@D@std@@V?$allocator@D@2@@std@@",
    "class",
    "std::basic_string<char, struct std::char_traits<char>, class std::allocator<char>>",
  ],
  [".?AV?$Fixed@$0BA@$0?0$00@@", "class", "Fixed<16, -1, 1>"],
  [".?AV?$A@$$A6AHH@Z@@", "class", "A<int __cdecl(int)>"],
  [
    ".?AV?$A@P6AHHPEAD0@Z@@",
    "class",
    "A<int (__cdecl *)(int, char *, char *)>",
  ],
  [".?AV?$A@PEBD@@", "class", "A<char const *>"],
  [
    ".?AV?$Pair@VFoo@?A0x34DA03D7@@VBar@2@@@",
    "class",
    "Pair<class `anonymous namespace'::Foo, class `anonymous namespace'::Bar>",
  ],
  [".?AU?$W@PEBQEAD@@", "struct", "W<char *const *>"],
  [".?AU?$W@PEDSEAD@@", "struct", "W<char *const volatile *>"],
  [".?AU?$W@PEBQ6AXXZ@@", "struct", "W<void (__cdecl *const *)(void)>"],
  [".?AU?$W@AEAY01P6AXXZ@@", "struct", "W<void (__cdecl *(&)[2])(void)>"],
  [".?AU?$W@PEAY01PEAY02H@@", "struct", "W<int (*(*)[2])[3]>"],
  [".?AU?$W@$$BY0A@H@@", "struct", "W<int[]>"],
  [".?AU?$W@$$A6AXX_E@@", "struct", "W<void __cdecl(void) noexcept>"],
  [".?AU?$W@P6AXX_E@@", "struct", "W<void (__cdecl *)(void) noexcept>"],
  [".?AU?$W@PEQO@N@@H@@", "struct", "W<int N::O::*>"],
  [".?AU?$W@PERO@N@@Y02$$CBH@@", "struct", "W<int const (N::O::*)[3]>"],
  [".?AU?$W@PEQO@N@@P6AHH@Z@@", "struct", "W<int (__cdecl *N::O::*)(int)>"],
  [".?AU?$W@P8O@N@@EAAXXZ@@", "struct", "W<void (__cdecl N::O::*)(void)>"],
  [".?AU?$W@P8O@N@@AEXXZ@@", "struct", "W<void (__thiscall N::O::*)(void)>"],
  [
    ".?AU?$W@P8O@N@@EBAHHZ_E@@",
    "struct",
    "W<int (__cdecl N::O::*)(int, ...) const noexcept>",
  ],
  [
    ".?AU?$W@PEBQ8O@N@@EBAHXZ@@",
    "struct",
    "W<int (__cdecl N::O::*const *)(void) const>",
  ],
  [
    ".?AU?$W@AEAY01P8O@N@@EAAXHPEAD@Z@@",
    "struct",
    "W<void (__cdecl N::O::*(&)[2])(int, char *)>",
  ],
  [
    ".?AU?$W@$$A8@@EGDAXXZ@@",
    "struct",
    "W<void __cdecl(void) const volatile &>",
  ],
  [".?AU?$W@$$A8@@EHAAXXZ@@", "struct", "W<void __cdecl(void) &&>"],
  [".?AU?$W@P6AX$$T@Z@@", "struct", "W<void (__cdecl *)(std::nullptr_t)>"],
  [".?AU?$W@PEAPEIBH@@", "struct", "W<int const *__restrict *>"],
  [".?AU?$W@PEFBH@@", "struct", "W<int const __unaligned *>"],
  [
    ".?AU?$W@P6AXP8O@N@@EAAXH@Z0@ZPEQ12@H@@",
    "struct",
    "W<void (__cdecl *)(void (__cdecl N::O::*)(int), void (__cdecl N::O::*)(int)), int N::O::*>",
  ],
  [".?AUCaf\u00e9@@", "struct", "Caf\u00e9"],
  [
    ".?AV<lambda_ffa492133a711270f019f64b7c8b1c1e>@@",
    "class",
    "<lambda_ffa492133a711270f019f64b7c8b1c1e>",
  ],
])("decodes %s", (encoded, tag, name) => {
  expect(readMsvcTypeName(encoded)).toEqual({ tag, name });
});

it.each([
  ["a class local to a function", ".?AUmarshaler@?1??make@impl@@YAHX@Z@"],
  ["a reference to a member", ".?AU?$W@AEQO@N@@H@@"],
  ["a member function without qualifiers", ".?AU?$W@P8O@N@@XXZ@@"],
  ["trailing text", ".?AVCDoc@@X"],
  ["a missing end", ".?AVCDoc@"],
  ["an unknown back-reference", ".?AVCDoc@7@"],
  ["a type that is not a class", ".H"],
  ["endless nesting", `.?AV?$A@${"PEA".repeat(5000)}H@@`],
  ["growing back-references", `.?AV?$A@${"V?$B@V1@V1@V1@V1@@@".repeat(400)}@@`],
])("leaves %s undecoded", (_, encoded) => {
  expect(readMsvcTypeName(encoded)).toBeNull();
});
