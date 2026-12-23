import { getAccount, profileComplete, submitApplication } from './career.js';
import { clearPendingJob, clearSession, getToken, setPendingJob } from './session.js';

export async function startApplication(code) {
  setPendingJob(code);
  if (!getToken()) {
    location.assign('/masuk.html');
    return;
  }
  let user;
  try { user = await getAccount(); }
  catch (error) {
    if (error.status !== 401 && error.status !== 403) throw error;
    clearSession();
    setPendingJob(code);
    location.assign('/masuk.html');
    return;
  }
  if (!profileComplete(user)) {
    location.assign('/profil.html');
    return;
  }
  await submitApplication(code);
  clearPendingJob();
  location.assign('/lamaran.html?submitted=1');
}
