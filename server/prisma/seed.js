import prisma from "../src/config/prisma.js";
import { hashPassword } from "../src/utils/password.js";

const uid = (prefix, n) => `${prefix}-0000-4000-8000-${String(n).padStart(12, "0")}`;

const ids = {
    admin: uid("aaaaaaaa", 1),
    seller: uid("aaaaaaaa", 2),
    alice: uid("aaaaaaaa", 3),
    bob: uid("aaaaaaaa", 4),
    categories: {
        technology: uid("bbbbbbbb", 1),
        watches: uid("bbbbbbbb", 2),
        art: uid("bbbbbbbb", 3),
        fashion: uid("bbbbbbbb", 4),
        home: uid("bbbbbbbb", 5),
        collectibles: uid("bbbbbbbb", 6),
    },
    products: {
        macbook: uid("cccccccc", 1),
        rolex: uid("cccccccc", 2),
        painting: uid("cccccccc", 3),
        birkin: uid("cccccccc", 4),
        teapot: uid("cccccccc", 5),
        gshock: uid("cccccccc", 6),
    },
    auctions: {
        macbook: uid("dddddddd", 1),
        rolex: uid("dddddddd", 2),
        painting: uid("dddddddd", 3),
        birkin: uid("dddddddd", 4),
        teapot: uid("dddddddd", 5),
        gshock: uid("dddddddd", 6),
    },
    bids: {
        b1: uid("eeeeeeee", 1),
        b2: uid("eeeeeeee", 2),
        b3: uid("eeeeeeee", 3),
        b4: uid("eeeeeeee", 4),
        b5: uid("eeeeeeee", 5),
    },
    order: uid("ffffffff", 1),
    payment: uid("ffffffff", 2),
};

const PASSWORDS = {
    admin: "Admin@123",
    seller: "Seller@123",
    alice: "Alice@123",
    bob: "Bob@123",
};

const now = new Date();
const minutesFromNow = (m) => new Date(now.getTime() + m * 60_000);
const hoursFromNow = (h) => new Date(now.getTime() + h * 3600_000);

const image = (url) => url;

const cleanup = async (tx) => {
    const auctionIds = Object.values(ids.auctions);
    const productIds = Object.values(ids.products);
    const categoryIds = Object.values(ids.categories);
    const userIds = [ids.admin, ids.seller, ids.alice, ids.bob];

    await tx.paymentEvent.deleteMany({ where: { paymentId: ids.payment } });
    await tx.payment.deleteMany({ where: { id: ids.payment } });
    await tx.order.deleteMany({ where: { id: ids.order } });
    await tx.walletTransaction.deleteMany({ where: { userId: { in: userIds } } });
    await tx.bid.deleteMany({ where: { auctionId: { in: auctionIds } } });
    await tx.watchlist.deleteMany({ where: { auctionId: { in: auctionIds } } });
    await tx.auctionModerationReview.deleteMany({ where: { auctionId: { in: auctionIds } } });
    await tx.auctionStatusHistory.deleteMany({ where: { auctionId: { in: auctionIds } } });
    await tx.auction.deleteMany({ where: { id: { in: auctionIds } } });
    await tx.productImage.deleteMany({ where: { productId: { in: productIds } } });
    await tx.product.deleteMany({ where: { id: { in: productIds } } });
    await tx.category.deleteMany({ where: { id: { in: categoryIds } } });
    await tx.refreshToken.deleteMany({ where: { userId: { in: userIds } } });
    await tx.user.deleteMany({ where: { id: { in: userIds } } });
};

const seedUsers = async (tx, hashedPasswords) => {
    const users = [
        { id: ids.admin, email: "admin@auction.local", fullName: "Quản trị viên", role: "ADMIN", balance: "0", passwordHash: hashedPasswords.admin },
        { id: ids.seller, email: "seller@auction.local", fullName: "Nguyễn Văn Bán", role: "USER", balance: "0", passwordHash: hashedPasswords.seller },
        { id: ids.alice, email: "alice@auction.local", fullName: "Trần Thị An", role: "USER", balance: "100000000", passwordHash: hashedPasswords.alice },
        { id: ids.bob, email: "bob@auction.local", fullName: "Lê Minh Bảo", role: "USER", balance: "80000000", passwordHash: hashedPasswords.bob },
    ];

    for (const user of users) {
        await tx.user.create({ data: user });
    }
};

const seedCategories = async (tx) => {
    const categories = [
        { id: ids.categories.technology, name: "Đồ công nghệ", slug: "do-cong-nghe", description: "Laptop, điện thoại, máy ảnh và phụ kiện công nghệ." },
        { id: ids.categories.watches, name: "Đồng hồ & Trang sức", slug: "dong-ho-trang-suc", description: "Đồng hồ cao cấp và trang sức quý." },
        { id: ids.categories.art, name: "Nghệ thuật & Đồ cổ", slug: "nghe-thuat-do-co", description: "Tranh, tượng và đồ cổ có giá trị sưu tầm." },
        { id: ids.categories.fashion, name: "Thời trang Limited", slug: "thoi-trang-limited", description: "Túi xách, thời trang hàng hiệu bản giới hạn." },
        { id: ids.categories.home, name: "Gia dụng", slug: "gia-dung", description: "Đồ gia dụng, nội thất và trang trí." },
        { id: ids.categories.collectibles, name: "Đồ sưu tầm", slug: "do-suu-tam", description: "Đồng hồ, đĩa than và vật phẩm sưu tầm." },
    ];
    for (const category of categories) {
        await tx.category.create({ data: { ...category, isActive: true } });
    }
};

const seedProducts = async (tx) => {
    const products = [
        {
            id: ids.products.macbook,
            sellerId: ids.seller,
            categoryId: ids.categories.technology,
            name: "MacBook Pro 14-inch M3 Pro",
            condition: "Mới 99%",
            description: "MacBook Pro 14 inch chip M3 Pro, 18GB RAM, 512GB SSD, còn bảo hành Apple.",
            specifications: { chip: "Apple M3 Pro", ram: "18GB", storage: "512GB SSD", warranty: "6 tháng" },
            images: [image("https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=900&q=85")],
        },
        {
            id: ids.products.rolex,
            sellerId: ids.seller,
            categoryId: ids.categories.watches,
            name: "Rolex Submariner 116610LN",
            condition: "Đã qua sử dụng - Tốt",
            description: "Rolex Submariner Date 116610LN, full box, giấy tờ đầy đủ.",
            specifications: { brand: "Rolex", model: "116610LN", movement: "Automatic", year: 2019 },
            images: [image("https://images.unsplash.com/photo-1523170335258-f5ed11844a49?w=900&q=85")],
        },
        {
            id: ids.products.painting,
            sellerId: ids.seller,
            categoryId: ids.categories.art,
            name: "Tranh sơn dầu phong cảnh Đà Lạt",
            condition: "Mới",
            description: "Tranh sơn dầu vẽ tay phong cảnh Đà Lạt, có chữ ký họa sĩ.",
            specifications: { medium: "Sơn dầu trên toan", size: "60x80cm", artist: "Nguyễn Họa" },
            images: [image("https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?w=900&q=85")],
        },
        {
            id: ids.products.birkin,
            sellerId: ids.seller,
            categoryId: ids.categories.fashion,
            name: "Túi Hermès Birkin 25 Togo",
            condition: "Mới 100%",
            description: "Túi Hermès Birkin 25 da Togo, màu Gold, đầy đủ phụ kiện.",
            specifications: { brand: "Hermès", model: "Birkin 25", material: "Da Togo", color: "Gold" },
            images: [image("https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=900&q=85")],
        },
        {
            id: ids.products.teapot,
            sellerId: ids.seller,
            categoryId: ids.categories.home,
            name: "Bộ ấm trà gốm sứ Bát Tràng",
            condition: "Mới",
            description: "Bộ ấm trà gốm sứ Bát Tràng vẽ tay, 1 ấm 6 chén.",
            specifications: { origin: "Bát Tràng, Việt Nam", material: "Gốm sứ", pieces: 7 },
            images: [image("https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?w=900&q=85")],
        },
        {
            id: ids.products.gshock,
            sellerId: ids.seller,
            categoryId: ids.categories.collectibles,
            name: "Casio G-Shock GA-2100 Limited",
            condition: "Mới 100%",
            description: "Casio G-Shock GA-2100 phiên bản giới hạn, chống nước 200m.",
            specifications: { brand: "Casio", model: "GA-2100", waterResist: "200m", edition: "Limited" },
            images: [image("https://images.unsplash.com/photo-1547996160-81dfa63595aa?w=900&q=85")],
        },
    ];

    for (const product of products) {
        const { images, ...data } = product;
        await tx.product.create({
            data: {
                ...data,
                images: { create: images.map((imageUrl, sortOrder) => ({ imageUrl, sortOrder })) },
            },
        });
    }
};

const seedAuctions = async (tx) => {
    const auctions = [
        {
            id: ids.auctions.macbook,
            productId: ids.products.macbook,
            startingPrice: "30000000",
            currentPrice: "33000000",
            customIncrement: "1000000",
            buyNowPrice: "45000000",
            startTime: minutesFromNow(-30),
            endTime: hoursFromNow(48),
            status: "ACTIVE",
            approvalStatus: "APPROVED",
        },
        {
            id: ids.auctions.rolex,
            productId: ids.products.rolex,
            startingPrice: "200000000",
            currentPrice: "210000000",
            customIncrement: "5000000",
            buyNowPrice: "280000000",
            startTime: hoursFromNow(-1),
            endTime: hoursFromNow(72),
            status: "ACTIVE",
            approvalStatus: "APPROVED",
        },
        {
            id: ids.auctions.painting,
            productId: ids.products.painting,
            startingPrice: "5000000",
            currentPrice: "5000000",
            customIncrement: "500000",
            buyNowPrice: null,
            startTime: hoursFromNow(1),
            endTime: hoursFromNow(48),
            status: "SCHEDULED",
            approvalStatus: "APPROVED",
        },
        {
            id: ids.auctions.birkin,
            productId: ids.products.birkin,
            startingPrice: "300000000",
            currentPrice: "300000000",
            customIncrement: "10000000",
            buyNowPrice: "420000000",
            startTime: hoursFromNow(2),
            endTime: hoursFromNow(72),
            status: "SCHEDULED",
            approvalStatus: "PENDING",
        },
        {
            id: ids.auctions.teapot,
            productId: ids.products.teapot,
            startingPrice: "800000",
            currentPrice: "950000",
            customIncrement: "50000",
            buyNowPrice: null,
            startTime: hoursFromNow(-48),
            endTime: hoursFromNow(-24),
            status: "ENDED",
            approvalStatus: "APPROVED",
            winnerId: ids.alice,
        },
        {
            id: ids.auctions.gshock,
            productId: ids.products.gshock,
            startingPrice: "3000000",
            currentPrice: "3000000",
            customIncrement: "300000",
            buyNowPrice: "5000000",
            startTime: minutesFromNow(-5),
            endTime: minutesFromNow(5),
            status: "ACTIVE",
            approvalStatus: "APPROVED",
        },
    ];

    for (const auction of auctions) {
        await tx.auction.create({ data: auction });
    }
};

const seedBids = async (tx) => {
    const bids = [
        { id: ids.bids.b1, auctionId: ids.auctions.macbook, bidderId: ids.alice, amount: "31000000", createdAt: minutesFromNow(-3) },
        { id: ids.bids.b2, auctionId: ids.auctions.macbook, bidderId: ids.bob, amount: "32000000", createdAt: minutesFromNow(-2) },
        { id: ids.bids.b3, auctionId: ids.auctions.macbook, bidderId: ids.alice, amount: "33000000", createdAt: minutesFromNow(-1) },
        { id: ids.bids.b4, auctionId: ids.auctions.rolex, bidderId: ids.bob, amount: "210000000", createdAt: minutesFromNow(-5) },
        { id: ids.bids.b5, auctionId: ids.auctions.teapot, bidderId: ids.alice, amount: "950000", createdAt: hoursFromNow(-24) },
    ];
    for (const bid of bids) {
        await tx.bid.create({ data: bid });
    }
};

const seedModerationAndHistory = async (tx) => {
    const approved = [
        ids.auctions.macbook,
        ids.auctions.rolex,
        ids.auctions.painting,
        ids.auctions.teapot,
        ids.auctions.gshock,
    ];
    for (const auctionId of approved) {
        await tx.auctionModerationReview.create({
            data: { auctionId, reviewerId: ids.admin, status: "APPROVED", reason: "Seed approved", reviewedAt: now },
        });
    }

    const histories = [
        { auctionId: ids.auctions.macbook, fromStatus: "SCHEDULED", toStatus: "ACTIVE" },
        { auctionId: ids.auctions.rolex, fromStatus: "SCHEDULED", toStatus: "ACTIVE" },
        { auctionId: ids.auctions.painting, toStatus: "SCHEDULED" },
        { auctionId: ids.auctions.birkin, toStatus: "SCHEDULED" },
        { auctionId: ids.auctions.teapot, fromStatus: "SCHEDULED", toStatus: "ACTIVE" },
        { auctionId: ids.auctions.teapot, fromStatus: "ACTIVE", toStatus: "ENDED" },
        { auctionId: ids.auctions.gshock, fromStatus: "SCHEDULED", toStatus: "ACTIVE" },
    ];
    for (const history of histories) {
        await tx.auctionStatusHistory.create({ data: history });
    }
};

const seedOrdersAndWallet = async (tx) => {
    await tx.order.create({
        data: {
            id: ids.order,
            auctionId: ids.auctions.teapot,
            buyerId: ids.alice,
            sellerId: ids.seller,
            totalAmount: "950000",
            status: "PAID",
        },
    });
    await tx.payment.create({
        data: {
            id: ids.payment,
            orderId: ids.order,
            paymentMethod: "WALLET",
            provider: "INTERNAL",
            amount: "950000",
            status: "SUCCESS",
            paidAt: hoursFromNow(-24),
        },
    });

    await tx.walletTransaction.createMany({
        data: [
            { userId: ids.alice, type: "DEPOSIT", amount: "100000000", balanceAfter: "100000000", status: "COMPLETED", description: "Seed initial balance" },
            { userId: ids.bob, type: "DEPOSIT", amount: "80000000", balanceAfter: "80000000", status: "COMPLETED", description: "Seed initial balance" },
        ],
    });
};

const seed = async () => {
    if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required.");

    // Hash passwords BEFORE the transaction — bcrypt is CPU-bound and would
    // otherwise blow the interactive transaction timeout.
    const hashedPasswords = {
        admin: await hashPassword(PASSWORDS.admin),
        seller: await hashPassword(PASSWORDS.seller),
        alice: await hashPassword(PASSWORDS.alice),
        bob: await hashPassword(PASSWORDS.bob),
    };

    await prisma.$transaction(async (tx) => {
        await cleanup(tx);
        await seedUsers(tx, hashedPasswords);
        await seedCategories(tx);
        await seedProducts(tx);
        await seedAuctions(tx);
        await seedBids(tx);
        await seedModerationAndHistory(tx);
        await seedOrdersAndWallet(tx);
    }, { timeout: 30000 });

    console.log("Seeded demo data:");
    console.log("  Admin   admin@auction.local  / Admin@123");
    console.log("  Seller  seller@auction.local / Seller@123");
    console.log("  Bidder  alice@auction.local  / Alice@123  (100,000,000 VND)");
    console.log("  Bidder  bob@auction.local    / Bob@123    (80,000,000 VND)");
    console.log("  6 categories, 6 products, 6 auctions, 5 bids, 1 paid order.");
};

try {
    await seed();
} catch (error) {
    console.error("Unable to seed demo data:", error.message);
    process.exitCode = 1;
} finally {
    await prisma.$disconnect();
}

