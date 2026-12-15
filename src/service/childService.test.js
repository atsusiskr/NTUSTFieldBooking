import api from "../baseApi.js";
import { createMyChild, listMyChildren } from "./childService";

jest.mock("../baseApi.js", () => ({
    __esModule: true,
    default: { get: jest.fn(), post: jest.fn() },
}));

beforeEach(() => jest.clearAllMocks());

test("loads the current user's children from the items field", async () => {
    const items = [{ id: "child-1", name: "小明" }];
    api.get.mockResolvedValue({ data: { items, page: 1, page_size: 10, total: 1 } });
    await expect(listMyChildren()).resolves.toEqual(items);
    expect(api.get).toHaveBeenCalledWith("/me/children");
});

test("submits only the child registration fields", async () => {
    const child = { name: "小明", birth_date: "2020-04-03", gender: "male" };
    api.post.mockResolvedValue({ data: { id: "child-1", ...child } });
    await expect(createMyChild(child)).resolves.toEqual({ id: "child-1", ...child });
    expect(api.post).toHaveBeenCalledWith("/me/children", child);
});
