import { auth } from "../utils/firebase.js";

export const getCurrentUserToken = async () => {
    if (!auth.currentUser) return null;
    try {
        return await auth.currentUser.getIdToken(true); // Force refresh
    } catch (error) {
        console.error("Error getting user token:", error);
        return null;
    }
};
