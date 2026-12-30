export interface GuestTip {
  id: string;
  title: string;
  summary: string;
  bullets: string[];
}

export const GUEST_TIPS: GuestTip[] = [
  {
    id: "checkin-checkout",
    title: "Giờ lưu trú & trả phòng",
    summary: "Lưu ý nhẹ để bạn chủ động sắp xếp lịch trình thoải mái nhất.",
    bullets: [
      "Nếu cần gia hạn thêm giờ hoặc ở lại thêm đêm, hãy nhắn Zalo sớm để Fish kiểm tra lịch phòng trống nhé.",
      "Trước khi rời phòng, vui lòng kiểm tra lại sạc điện thoại, tai nghe, giấy tờ và tắt điều hòa, đèn, máy chiếu.",
    ],
  },
  {
    id: "projector-netflix",
    title: "Máy chiếu & Netflix chill tối",
    summary: "Mẹo nhỏ giúp buổi xem phim trong phòng mượt mà hơn.",
    bullets: [
      "Kéo rèm và chuyển sang đèn ngủ ấm để màn chiếu sắc nét, dịu mắt hơn.",
      "Nếu điều khiển máy chiếu phản hồi chậm hoặc ứng dụng cần đăng nhập lại, hãy nhắn Zalo để đội ngũ hỗ trợ ngay.",
    ],
  },
  {
    id: "quiet-hours",
    title: "Không gian riêng tư & yên tĩnh",
    summary: "Cùng giữ không khí dễ chịu cho bạn và các phòng lân cận.",
    bullets: [
      "Sau 22:00, mong bạn giảm nhẹ âm lượng loa/máy chiếu và tránh đóng mở cửa mạnh tay.",
      "Không hút thuốc trong phòng kín để giữ không gian luôn thơm tho, sạch sẽ.",
    ],
  },
  {
    id: "kitchen-care",
    title: "Bếp mini & ăn uống tại phòng",
    summary: "Thoải mái nấu ăn nhẹ hoặc gọi đồ ăn đêm về phòng.",
    bullets: [
      "Bật hút mùi hoặc mở nhẹ cửa thoáng khi nấu các món có mùi đậm.",
      "Rác đồ ăn nên buộc gọn trong túi giúp phòng luôn sạch thoáng.",
    ],
  },
];

export const PUBLIC_SUPPORT_LINKS = {
  zalo: "https://zalo.me/0842655166",
  hotlineDisplay: "0842 655 166",
  hotlineHref: "tel:0842655166",
  dealGroup: "https://zalo.me/g/fipscs027",
  instagram: "https://www.instagram.com/fish.homestay",
  catalogueUrl: "https://www.fishhomestay.com",
} as const;
