import { LoginForm } from "./login-form";

const ERROR_MESSAGES: Record<string, string> = {
  callback:
    "로그인 링크가 만료되었거나 이미 사용되었습니다. 링크를 다시 받아 주세요.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 pb-[calc(3rem+env(safe-area-inset-bottom))] pt-[calc(3rem+env(safe-area-inset-top))]">
      <div className="mb-10">
        <h1 className="text-3xl font-bold">착</h1>
        <p className="mt-2 text-sm text-neutral-600">입어보고 고르는 내 옷장</p>
      </div>
      <LoginForm initialError={error ? ERROR_MESSAGES[error] : undefined} />
    </main>
  );
}
