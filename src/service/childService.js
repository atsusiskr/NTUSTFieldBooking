import api from "../baseApi.js";

export const listMyChildren = async () => {
    const response = await api.get("/me/children");
    if (!Array.isArray(response.data?.items)) throw new Error("Invalid children response");
    return response.data.items;
};

export const createMyChild = async ({ name, birth_date, gender }) => {
    const response = await api.post("/me/children", { name, birth_date, gender });
    return response.data;
};
