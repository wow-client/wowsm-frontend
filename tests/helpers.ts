export { navMock } from "./setup";

export function setLoggedIn(token = "test-token") {
  window.localStorage.setItem("wowsm_token", token);
}
