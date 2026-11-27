async function main() {
  const baseURL = process.env.API_URL;
  if (process.env.TAI_APP_ENV !== 'local-test' || baseURL !== 'http://127.0.0.1:5001/api/v1') throw Error('E_API_TARGET');
  const { TAI_TEST_EMAIL: email, TAI_TEST_PASSWORD: password } = process.env;
  if (!email?.endsWith('@example.test') || !password) throw Error('E_TEST_ACCOUNT');
  const loginResponse = await fetch(`${baseURL}/auth/login`, {
    redirect: 'error',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({email,password}),
  });
  const login = (await loginResponse.json()) as { data: { accessToken: string } };
  const token = login.data.accessToken;

  const slug = process.argv[2] ?? 'latihan-matematika-dasar';
  const practiceResponse = await fetch(`${baseURL}/exams/practice/${slug}`, {
    redirect: 'error',
    headers: { Authorization: `Bearer ${token}` },
  });
  const practice = (await practiceResponse.json()) as unknown;
  console.log(practiceResponse.status, practice);
}

main().catch((error) => {
  console.error(error.message === 'E_API_TARGET' ? 'E_API_TARGET' : 'E_HTTP_TEST');
  process.exitCode = 1;
});
