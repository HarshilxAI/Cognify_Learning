import axios from 'axios';

const baseURL = (import.meta.env.VITE_API_BASE_URL || '/api').trim();

const api = axios.create({
    baseURL,
    headers: {
        'Content-Type': 'application/json'
    },
    // Allow large assignment payloads (e.g. base64 voice instructions)
    maxBodyLength: Infinity,
    maxContentLength: Infinity
});

// Attach token to every request
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('neuroadapt_token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Handle 401 responses
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('neuroadapt_token');
            window.location.href = '/';
        }
        return Promise.reject(error);
    }
);

export default api;
