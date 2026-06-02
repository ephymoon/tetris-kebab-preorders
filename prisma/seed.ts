import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const items = [
  ['Шаурма', 'Классическая шаурма', 'Куриная шаурма', 290],
  ['Шаурма', 'Сырная шаурма', 'Курица, сырный соус, овощи', 340],
  ['Шаурма', 'Острая шаурма', 'Курица, халапеньо, фирменный соус', 330],
  ['Шаурма', 'Большая шаурма', 'Увеличенная порция мяса и овощей', 420],
  ['Кебаб', 'Кебаб в лаваше', 'Рубленое мясо, зелень, соус', 390],
  ['Кебаб', 'Кебаб тарелка', 'Кебаб, картофель, салат, соус', 520],
  ['Кебаб', 'Фалафель ролл', 'Фалафель, овощи, тахини', 310],
  ['Напитки', 'Айран', 'Охлажденный айран 0.3', 120],
  ['Напитки', 'Морс', 'Домашний ягодный морс 0.4', 150],
  ['Напитки', 'Лимонад', 'Лимонад 0.5', 160]
] as const;

async function main() {
  const adminIds = (process.env.ADMIN_TELEGRAM_IDS ?? '111111111')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);

  await prisma.adminUser.upsert({
    where: { telegramUserId: adminIds[0] },
    update: { isActive: true },
    create: {
      name: 'Тестовый кассир',
      role: 'cashier',
      telegramUserId: adminIds[0],
      telegramChatId: adminIds[0],
    },
  });

  const categories = ['Шаурма', 'Кебаб', 'Напитки'];
  for (const [index, name] of categories.entries()) {
    await prisma.menuCategory.upsert({
      where: { id: `seed-category-${index + 1}` },
      update: { name, sortOrder: index, isActive: true },
      create: { id: `seed-category-${index + 1}`, name, sortOrder: index },
    });
  }

  for (const [index, [categoryName, name, description, basePrice]] of items.entries()) {
    const category = await prisma.menuCategory.findFirstOrThrow({ where: { name: categoryName } });
    const item = await prisma.menuItem.upsert({
      where: { id: `seed-item-${index + 1}` },
      update: { categoryId: category.id, name, description, basePrice, isActive: true, sortOrder: index },
      create: {
        id: `seed-item-${index + 1}`,
        categoryId: category.id,
        name,
        description,
        basePrice,
        isFeatured: index < 3,
        sortOrder: index,
      },
    });

    if (categoryName !== 'Напитки') {
      const modifiers = [
        ['Без лука', 0],
        ['Острый соус', 30],
        ['Двойное мясо', 120],
        ['Сыр', 70],
      ] as const;
      for (const [modIndex, [modName, priceDelta]] of modifiers.entries()) {
        await prisma.menuItemModifier.upsert({
          where: { id: `${item.id}-modifier-${modIndex + 1}` },
          update: { name: modName, priceDelta, isActive: true, sortOrder: modIndex },
          create: {
            id: `${item.id}-modifier-${modIndex + 1}`,
            menuItemId: item.id,
            name: modName,
            priceDelta,
            sortOrder: modIndex,
          },
        });
      }
    }
  }

  const now = new Date();
  now.setMinutes(0, 0, 0);
  for (let i = 1; i <= 10; i += 1) {
    const start = new Date(now.getTime() + i * 30 * 60 * 1000);
    const end = new Date(start.getTime() + 15 * 60 * 1000);
    await prisma.pickupSlot.upsert({
      where: { id: `seed-slot-${i}` },
      update: { slotStart: start, slotEnd: end, capacity: 4, isClosedManually: false },
      create: { id: `seed-slot-${i}`, slotStart: start, slotEnd: end, capacity: 4 },
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
