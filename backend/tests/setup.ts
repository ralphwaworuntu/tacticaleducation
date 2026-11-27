if (process.env.TAI_APP_ENV !== 'local-test') throw new Error('E_CMD_PROFILE');
// D.3B must verify instance identity and grants before integration runs.
throw new Error('E_DB_PROVISIONING_PENDING');
