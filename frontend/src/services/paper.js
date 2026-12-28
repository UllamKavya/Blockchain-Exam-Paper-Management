import axios from 'axios';

const API_URL =
    import.meta.env.VITE_API_URL || 'http://localhost:5000';

export async function uploadPaper(file) {
    const form = new FormData();
    form.append('paper', file);

    const response = await axios.post(
        `${API_URL}/api/papers/upload`,
        form,
        {
            headers: {
                'Content-Type': 'multipart/form-data'
            }
        }
    );

    return response.data;
}
