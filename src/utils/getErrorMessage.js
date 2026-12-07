// utils/getErrorMessage.js
export function getErrorMessage(err) {
  if (err.response?.data?.message) {
    return err.response.data.message;
  }
  if (err.request) {
    return "Cannot reach server. Check your connection.";
  }
  return "Something went wrong";
}   