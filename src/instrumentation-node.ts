import { setDefaultAutoSelectFamilyAttemptTimeout } from "node:net";

/*
  Node hanya memberi 250 ms untuk tiap percobaan koneksi. Dari Indonesia ke
  server di Amerika waktunya hampir sama, jadi WakaTime dan layanan lain gagal
  tersambung secara acak. Batas ini dilonggarkan untuk semua fetch di server.
*/
setDefaultAutoSelectFamilyAttemptTimeout(2500);
