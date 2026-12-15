import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import ChildrenSection from "./ChildrenSection";
import { createMyChild, listMyChildren } from "../../service/childService";

jest.mock("../../service/childService", () => ({
    createMyChild: jest.fn(),
    listMyChildren: jest.fn(),
}));

beforeEach(() => {
    jest.clearAllMocks();
    listMyChildren.mockResolvedValue([]);
});

test("requires parent confirmation before registering a child, then shows the saved child", async () => {
    createMyChild.mockResolvedValue({
        id: "child-1", name: "小明", birth_date: "2020-04-03", gender: "male", age: 6,
    });
    render(<ChildrenSection />);

    expect(await screen.findByText("一般民眾")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "登記小孩" }));
    expect(screen.queryByLabelText("小孩姓名")).toBeNull();

    fireEvent.click(screen.getByRole("checkbox", { name: "我是這位小孩的家長，確認要登記小孩資料。" }));
    fireEvent.change(screen.getByLabelText("小孩姓名"), { target: { value: " 小明 " } });
    fireEvent.change(screen.getByLabelText("出生日期"), { target: { value: "2020-04-03" } });
    fireEvent.change(screen.getByLabelText("性別"), { target: { value: "male" } });
    fireEvent.click(screen.getByRole("button", { name: "確認登記" }));

    await waitFor(() => expect(createMyChild).toHaveBeenCalledWith({
        name: "小明", birth_date: "2020-04-03", gender: "male",
    }));
    expect(await screen.findByText("家長")).toBeTruthy();
    expect(screen.getByText("小明")).toBeTruthy();
    expect(screen.getByText("小孩資料已登記成功。")).toBeTruthy();
});
