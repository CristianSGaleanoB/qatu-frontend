import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    GoogleAuthProvider,
    signInWithPopup
} from "firebase/auth";
import { auth } from "../utils/firebase.js";
import { apiClient } from "./apiClient.js";
import { inactivityManager } from "../../core/InactivityManager.js";

let currentUser = null;
const subscribers = new Set();

// --- Promise-based manager to resolve race conditions ---
const authPromiseManager = {
    resolve: null,
    reject: null,
    create() {
        return new Promise((resolve, reject) => {
            this.resolve = resolve;
            this.reject = reject;
        });
    },
    clear() {
        this.resolve = null;
        this.reject = null;
    }
};

const updateUser = (userData) => {
    currentUser = userData;
    if (userData) {
        localStorage.setItem('userProfile', JSON.stringify(userData));
        if (authPromiseManager.resolve) {
            authPromiseManager.resolve(userData);
        }
    } else {
        localStorage.removeItem('userProfile');
        if (authPromiseManager.reject) {
            authPromiseManager.reject(new Error("User signed out or login failed."));
        }
    }
    authPromiseManager.clear();
    subscribers.forEach(callback => callback(currentUser));
};

onAuthStateChanged(auth, async (user) => {
    if (user) {
        try {
            // Attempt to fetch the user profile from our backend
            const profile = await apiClient.get('/users/me');

            // Defensive check for fullName
            if (!profile.fullName) {
                profile.fullName = user.displayName || user.email.split('@')[0].replace(/[._]/g, ' ');
            }

            updateUser({ ...profile, uid: user.uid, email: user.email });
        } catch (error) {
            console.warn("Failed to fetch user profile, attempting auto-creation:", error.message);
            if (error.message?.includes('User not found in application database')) {
                try {
                    // This is a valid Firebase user logging in for the first time.
                    // Let's create a profile for them in our backend.
                    const fullName = user.displayName || user.email.split('@')[0].replace(/[._]/g, ' ');
                    const newProfile = await apiClient.post('/users', { fullName });
                    updateUser({ ...newProfile, uid: user.uid, email: user.email });
                    console.log('✅ User auto-created in backend');
                } catch (createError) {
                    console.error("Fatal: Failed to auto-create user in backend.", createError);
                    // If we can't create the user, we can't proceed. Sign them out.
                    await signOut(auth);
                    updateUser(null);
                }
            } else {
                // For other errors (e.g., server down), we can't resolve the user's state.
                console.error("An unexpected error occurred during profile fetch.", error);
                await signOut(auth);
                updateUser(null);
            }
        }
        inactivityManager.startActivityMonitoring();
    } else {
        updateUser(null);
        inactivityManager.stopActivityMonitoring();
    }
});

export const signUp = async (email, password) => {
    try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const fullName = email.split('@')[0].replace(/[._]/g, ' ');
        // The onAuthStateChanged listener will handle user creation. We just need to wait for it.
        const authPromise = authPromiseManager.create();
        const profile = await apiClient.post('/users', { fullName });
        updateUser({ ...profile, uid: userCredential.user.uid, email: userCredential.user.email });

        const loggedInUser = await authPromise;
        return { success: true, user: loggedInUser };
    } catch (error) {
        await signOut(auth);
        return { success: false, error: error.message };
    }
};

export const signIn = async (email, password) => {
    try {
        const authPromise = authPromiseManager.create();
        await signInWithEmailAndPassword(auth, email, password);
        const user = await authPromise;
        return { success: true, user };
    } catch (error) {
        updateUser(null); // Ensure state is clean on failure
        return { success: false, error: error.message };
    }
};

export const signInWithGoogle = async () => {
    try {
        const provider = new GoogleAuthProvider();
        const authPromise = authPromiseManager.create();
        await signInWithPopup(auth, provider);
        const user = await authPromise;
        return { success: true, user };
    } catch (error) {
        console.error("Error signing in with Google:", error);
        updateUser(null); // Ensure state is clean on failure
        return { success: false, error: error.message };
    }
};

export const signOutUser = async () => {
    try {
        await signOut(auth);
        // onAuthStateChanged will handle updateUser(null)
        inactivityManager.stopActivityMonitoring();
        localStorage.removeItem('userProfile');
        localStorage.removeItem('lastActivity');
        localStorage.removeItem('sessionWarningShown');
        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

export const getCurrentUser = () => currentUser;

export const subscribe = (callback) => {
    if (typeof callback !== 'function') {
        console.error("Subscriber is not a function");
        return () => { };
    }
    subscribers.add(callback);
    callback(currentUser);
    return () => subscribers.delete(callback);
};