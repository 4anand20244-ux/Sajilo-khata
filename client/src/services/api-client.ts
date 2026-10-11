import { logout } from "@/store/slices/authSlice";
import { store } from "@/store/store";
import { apiBase, IS_OFFLINE_BUILD } from "@/lib/server";
import axios from "axios";

export const api = axios.create({
    baseURL: apiBase(),
})

// attach token automatically
api.interceptors.request.use((config) => {
    const token = store.getState().auth.token

    if (token) {
        config.headers.Authorization = `Bearer ${token}`
    }

    return config
})

// global error handler
api.interceptors.response.use(
    (res) => res,
    (err) => {
        if (err.response?.status === 401) { 
            store.dispatch(logout())
            window.location.href = "/login"
        }

        // ✅ add this
        if (
            err.response?.status === 403 &&
            err.response?.data?.message === "SUBSCRIPTION_EXPIRED"
        ) {
            // store.dispatch(logout())
            window.location.href = "/trial-expired"
        }

        // Offline .exe: lifetime license required (trial over, not activated)
        if (
            err.response?.status === 403 &&
            err.response?.data?.message === "LICENSE_REQUIRED"
        ) {
            if (IS_OFFLINE_BUILD && window.location.pathname !== "/dashboard/license") {
                window.location.href = "/dashboard/license"
            }
        }

        return Promise.reject(err)
    }
)