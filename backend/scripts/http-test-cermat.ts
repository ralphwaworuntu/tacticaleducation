async function main() {
  const baseURL = process.env.API_URL;
  if (process.env.TAI_APP_ENV !== 'local-test' || baseURL !== 'http://127.0.0.1:5001/api/v1') throw Error('E_API_TARGET');
  const { TAI_TEST_EMAIL: email, TAI_TEST_PASSWORD: password } = process.env;
  if (!email?.endsWith('@example.test') || !password) throw Error('E_TEST_ACCOUNT');
  console.log('Using baseURL:', baseURL);
  const loginResponse = await fetch(`${baseURL}/auth/login`, {
    redirect: 'error',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({email,password}),
  });
  const login = (await loginResponse.json()) as { data: { accessToken: string } };
  const token = login.data.accessToken;

  const modes = ['NUMBER', 'LETTER'] as const;
  for (const mode of modes) {
    const startResponse = await fetch(`${baseURL}/exams/cermat/session`, {
    redirect: 'error',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ mode }),
    });
    const data = (await startResponse.json()) as { status: string; data?: { mode: string; baseSet: string[] } };
    console.log(mode, data.status, data.data?.mode, data.data?.baseSet);
  }
}

main().catch((error) => {
  console.error(error.message === 'E_API_TARGET' ? 'E_API_TARGET' : 'E_HTTP_TEST');
  process.exitCode = 1;
});
