import { concatBytes as concat } from "../../../tests/fixtures/bufferConcat.js";
import { crc32, deflateRawSync, gzipSync } from "node:zlib";

export const SAMPLE_KERNEL_BANNER =
  "Linux version 6.6.0 (build@host) (gcc (Debian 12.2.0-14) 12.2.0, GNU ld (GNU Binutils for Debian) 2.40) #1 SMP";

export const SAMPLE_KERNEL_CONFIG = [
  "#",
  "# Linux/arm64 6.6.0 Kernel Configuration",
  "#",
  "CONFIG_SECURITY_SELINUX=y",
  "CONFIG_STACKPROTECTOR=y",
  "CONFIG_MODULE_SIG=m",
  'CONFIG_LOCALVERSION=""',
  'CONFIG_DEFAULT_HOSTNAME="(none)"',
  'CONFIG_CMDLINE="console=ttyS0 \\"debug\\""',
  "CONFIG_HZ=250",
  "CONFIG_PAGE_OFFSET=0xC0000000",
  "# CONFIG_MODULE_SIG_FORCE is not set",
  "",
].join("\n");

export const embeddedKernelConfig = (
  text: string = SAMPLE_KERNEL_CONFIG,
): Buffer =>
  concat(
    Buffer.from("IKCFG_ST"),
    gzipSync(Buffer.from(text, "latin1")),
    Buffer.from("IKCFG_ED"),
  );

const elfPrefix = (): Buffer => {
  const header = Buffer.alloc(64);
  header[0] = 0x7f;
  header[1] = 0x45;
  header[2] = 0x4c;
  header[3] = 0x46;
  header[4] = 2;
  header[5] = 1;
  return header;
};

export const kernelBuildConfigFixture = (): Buffer =>
  concat(
    elfPrefix(),
    Buffer.from(`${SAMPLE_KERNEL_BANNER}\0`, "latin1"),
    Buffer.from("IKCFG_ST not a gzip member\0", "latin1"),
    embeddedKernelConfig(),
  );

export const plainIkcfgStringFixture = (): Buffer =>
  concat(
    elfPrefix(),
    Buffer.from(`${SAMPLE_KERNEL_BANNER}\0`, "latin1"),
    Buffer.from("ordinary IKCFG_ST string without gzip\0", "latin1"),
  );

export const truncatedKernelConfigFixture = (): Buffer => {
  const member = gzipSync(Buffer.from(SAMPLE_KERNEL_CONFIG, "latin1"));
  return concat(
    elfPrefix(),
    Buffer.from(`${SAMPLE_KERNEL_BANNER}\0`, "latin1"),
    Buffer.from("IKCFG_ST"),
    member.subarray(0, 12),
  );
};

export const trailingBytesKernelConfigFixture = (): Buffer =>
  concat(
    elfPrefix(),
    Buffer.from("IKCFG_ST"),
    gzipSync(Buffer.from(SAMPLE_KERNEL_CONFIG, "latin1")),
    Buffer.from("junk"),
    Buffer.from("IKCFG_ED"),
  );

export const nonConfigGzipFixture = (): Buffer =>
  concat(
    elfPrefix(),
    Buffer.from("IKCFG_ST"),
    gzipSync(Buffer.from("hello world\n", "latin1")),
    Buffer.from("IKCFG_ED"),
  );

export const badCrcKernelConfigFixture = (): Buffer => {
  const member = gzipSync(Buffer.from(SAMPLE_KERNEL_CONFIG, "latin1"));
  const crc = member.length - 8;
  member.writeUInt32LE((member.readUInt32LE(crc) ^ 0xffffffff) >>> 0, crc);
  return concat(
    elfPrefix(),
    Buffer.from("IKCFG_ST"),
    member,
    Buffer.from("IKCFG_ED"),
  );
};

export interface BzImageFixtureOptions {
  readonly version?: number;
  readonly payloadOffset?: number;
  readonly decoyBanner?: string;
}

export const bzImageFixture = (
  payload: Buffer,
  options: BzImageFixtureOptions = {},
): Buffer => {
  const setupSects = 4;
  const setupSize = (setupSects + 1) * 512;
  const payloadOffset = options.payloadOffset ?? 16;
  const fileOffset = setupSize + payloadOffset;
  const image = Buffer.alloc(fileOffset + payload.length);
  image[0x1f1] = setupSects;
  image.write("HdrS", 0x202, "latin1");
  image.writeUInt16LE(options.version ?? 0x0208, 0x206);
  image.writeUInt32LE(payloadOffset, 0x248);
  image.writeUInt32LE(payload.length, 0x24c);
  if (options.decoyBanner !== undefined)
    image.write(options.decoyBanner, 0x300, "latin1");
  payload.copy(image, fileOffset);
  return image;
};

const searchedPayload = (): Buffer =>
  concat(
    Buffer.from(`${SAMPLE_KERNEL_BANNER}\0`, "latin1"),
    embeddedKernelConfig(),
  );

const withTrailingBytes = (plain: Buffer): Buffer =>
  concat(gzipSync(plain), Buffer.from([0xde, 0xad, 0xbe, 0xef]));

export const bzImageGzipFixture = (): Buffer =>
  bzImageFixture(withTrailingBytes(searchedPayload()), {
    decoyBanner: "Linux version 1.0.0 (decoy@setup) (gcc) #0\n",
  });

export const bzImageTruncatedGzipFixture = (): Buffer =>
  bzImageFixture(gzipSync(searchedPayload()).subarray(0, 24));

export const bzImageXzFixture = (): Buffer =>
  bzImageFixture(
    concat(Buffer.from([0xfd, 0x37, 0x7a, 0x58, 0x5a, 0x00]), Buffer.alloc(8)),
  );

const UBUNTU_ARMHF_ZIMAGE_HEADER =
  "4d5a25e24d5a25e20000a0e10000a0e10000a0e10000a0e10000a0e10000a0e1f60300ea18286f01000000000082c6000102030445454545b4f2000040000000";

export const armZImageFixture = (): Buffer =>
  concat(
    Buffer.from(UBUNTU_ARMHF_ZIMAGE_HEADER, "hex"),
    gzipSync(searchedPayload()),
  );

export const efiZbootFixture = (): Buffer => {
  const header = Buffer.alloc(0x40);
  header.write("MZ", 0, "latin1");
  header.write("zimg", 4, "latin1");
  const payload = gzipSync(searchedPayload());
  header.writeUInt32LE(header.length, 8);
  header.writeUInt32LE(payload.length, 12);
  header.write("gzip", 24, "latin1");
  return concat(header, payload);
};

const UBUNTU_S390X_STARTUP =
  "a7f4000c000000005333393045500001a7f400cc07070707920100a31f00a718";

export const s390xBootImageFixture = (payload?: Buffer): Buffer =>
  concat(
    Buffer.alloc(0x10000),
    Buffer.from(UBUNTU_S390X_STARTUP, "hex"),
    payload ?? gzipSync(searchedPayload()),
  );

export const uncompressedS390xBootImageFixture = (): Buffer =>
  s390xBootImageFixture(searchedPayload());

export const headerCrcGzipMember = (
  plain: Buffer,
  headerCrc?: number,
): Buffer => {
  const header = concat(
    Buffer.from([0x1f, 0x8b, 0x08, 0x0a, 0, 0, 0, 0, 0, 0x03]),
    Buffer.from("config\0", "latin1"),
  );
  const checksum = Buffer.alloc(2);
  checksum.writeUInt16LE(headerCrc ?? crc32(header) & 0xffff);
  const trailer = Buffer.alloc(8);
  trailer.writeUInt32LE(crc32(plain), 0);
  trailer.writeUInt32LE(plain.length >>> 0, 4);
  return concat(header, checksum, deflateRawSync(plain), trailer);
};

export const LONG_KERNEL_CONFIG_STRING = Array.from(
  { length: 400 },
  (_, index) => `vendor/fw-${String(index).padStart(3, "0")}.bin`,
).join(" ");

export const longStringKernelConfigFixture = (): Buffer =>
  concat(
    elfPrefix(),
    embeddedKernelConfig(
      [
        "CONFIG_SECURITY_SELINUX=y",
        `CONFIG_EXTRA_FIRMWARE="${LONG_KERNEL_CONFIG_STRING} \\"q\\" \\\\"`,
        "",
      ].join("\n"),
    ),
  );
