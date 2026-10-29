/* eslint-disable @next/next/no-img-element */
import { DatabaseIcon } from "@/components/ui/field-icons";

/*
  Logo teknologi memakai berkas resmi, bukan set ikon UI. Warnanya diredam
  menjadi satu tinta maya supaya tetap terbaca sebagai cap kertas, bukan
  deretan logo berwarna yang memecah palet empat tinta.

  Berkasnya SVG statis, jadi elemen img dipakai langsung tanpa optimizer
  gambar. Ini juga menjaga rasio Hapi yang lebar tetap utuh.
*/
const MARKS: Record<string, string> = {
  TypeScript: "/tech/typescript.svg",
  JavaScript: "/tech/javascript.svg",
  PHP: "/tech/php.svg",
  "Next.js": "/tech/nextjs.svg",
  React: "/tech/react.svg",
  "Tailwind CSS": "/tech/tailwindcss.svg",
  "Node.js": "/tech/nodejs.svg",
  Laravel: "/tech/laravel.svg",
  "Hapi.js": "/tech/hapi.svg",
  Prisma: "/tech/prisma.svg",
  PostgreSQL: "/tech/postgresql.svg",
  Supabase: "/tech/supabase.svg",
  "AWS EC2": "/tech/aws-ec2.svg",
  S3: "/tech/aws-s3.svg",
  IAM: "/tech/aws-iam.svg",
  Git: "/tech/git.svg",
  Docker: "/tech/docker.svg",
  Postman: "/tech/postman.svg",
  Swift: "/tech/swift.svg",
  "iOS Development": "/tech/apple.svg",
};

export function TechMark({ name }: { name: string }) {
  if (name === "SQL") {
    return (
      <DatabaseIcon className="h-[18px] w-[18px] shrink-0 text-ink/80" />
    );
  }

  const src = MARKS[name];
  if (!src) return null;

  const wide = name === "Hapi.js";

  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      width={wide ? 24 : 18}
      height={wide ? 17 : 18}
      loading="lazy"
      decoding="async"
      draggable={false}
      className={`shrink-0 object-contain grayscale brightness-75 contrast-125 mix-blend-multiply ${
        wide ? "h-[17px] w-[24px]" : "h-[18px] w-[18px]"
      }`}
    />
  );
}
