import { apiGet, apiPatch, apiRequestVoid } from "@/lib/api-client";
import {
  accountOverviewSchema,
  updateProfileResponseSchema,
  type AccountOverview,
  type ChangePasswordInput,
  type UpdateProfileInput,
} from "../schemas";

export async function fetchAccountOverview(): Promise<AccountOverview> {
  return apiGet("/api/v1/account", accountOverviewSchema, { cache: "no-store" });
}

export async function updateProfileApi(input: UpdateProfileInput) {
  return apiPatch("/api/v1/account", input, updateProfileResponseSchema);
}

export async function changePasswordApi(input: ChangePasswordInput): Promise<void> {
  await apiRequestVoid("/api/v1/account/password", {
    method: "PUT",
    body: input,
  });
}
