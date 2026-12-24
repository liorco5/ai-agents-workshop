from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field

from app.models.benefit import VoucherStatus


class BenefitCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=200)
    merchant_name: str = Field(..., min_length=2, max_length=140)
    category: str = Field(default="כללי", min_length=1, max_length=80)
    discount_label: str = Field(..., min_length=1, max_length=80)
    price: int = Field(default=0, ge=0, le=100000)
    original_price: int = Field(default=0, ge=0, le=100000)
    description: str = Field(default="", max_length=2000)
    image_url: str | None = None
    campus_id: int | None = None
    max_claims: int | None = Field(default=None, ge=1, le=100000)
    max_per_user: int = Field(default=1, ge=1, le=50)
    expires_at: datetime | None = None
    is_active: bool = True


class BenefitUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=200)
    merchant_name: str | None = Field(default=None, min_length=2, max_length=140)
    category: str | None = Field(default=None, min_length=1, max_length=80)
    discount_label: str | None = Field(default=None, min_length=1, max_length=80)
    price: int | None = Field(default=None, ge=0, le=100000)
    original_price: int | None = Field(default=None, ge=0, le=100000)
    description: str | None = Field(default=None, max_length=2000)
    image_url: str | None = None
    campus_id: int | None = None
    max_claims: int | None = Field(default=None, ge=1, le=100000)
    max_per_user: int | None = Field(default=None, ge=1, le=50)
    expires_at: datetime | None = None
    is_active: bool | None = None


class BenefitResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    merchant_name: str
    category: str
    discount_label: str
    price: int
    original_price: int
    description: str
    image_url: str | None = None
    campus_id: int | None = None
    campus_name: str | None = None
    max_claims: int | None = None
    max_per_user: int = 1
    claimed_count: int = 0
    expires_at: datetime | None = None
    is_active: bool
    created_at: datetime


class VoucherRedemptionResponse(BaseModel):
    id: int
    user_id: int
    student_name: str
    student_email: str
    student_campus: str
    benefit_id: int
    benefit_title: str
    merchant_name: str
    discount_label: str
    price: int
    original_price: int
    benefit_image_url: str | None = None
    expires_at: datetime | None = None
    order_code: str
    qr_token: str
    status: VoucherStatus
    revoke_reason: str | None = None
    created_at: datetime
    redeemed_at: datetime | None = None
    redeemed_by_id: int | None = None


class VoucherVerifyRequest(BaseModel):
    order_code: str | None = Field(default=None, max_length=40)
    qr_token: str | None = Field(default=None, max_length=200)
    mark_redeemed: bool = True


class VoucherVerifyResponse(BaseModel):
    valid: bool
    message: str
    redemption: VoucherRedemptionResponse | None = None


class VoucherRevokeRequest(BaseModel):
    reason: str = Field(..., min_length=2, max_length=500)
