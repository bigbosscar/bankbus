import { Router } from 'express';
import { q } from '../db';
import { requireAuth } from '../lib/auth';
import { route } from '../lib/http';

export const metaRouter = Router();

metaRouter.use(requireAuth);

metaRouter.get(
  '/transaction-categories',
  route(async (_req, res) => {
    const rows = await q(
      'SELECT category_id, category_name, description FROM transaction_categories ORDER BY category_id',
    );
    res.json(rows);
  }),
);

metaRouter.get(
  '/constants',
  route(async (_req, res) => {
    res.json({
      accountTypes: ['Харилцах', 'Хадгаламж', 'Зээлийн'],
      currencies: ['MNT', 'USD', 'EUR'],
      accountStatuses: ['Active', 'Frozen', 'Closed'],
      cardTypes: ['Visa Debit', 'Visa Credit', 'Mastercard'],
      cardStatuses: ['Active', 'Blocked', 'Expired'],
      frequencies: ['Сар бүр', 'Долоо хоног бүр', 'Жил бүр', 'Нэг удаа'],
      billTypes: ['Цахилгаан', 'Ус', 'Дулаан', 'Интернет', 'Гар утас', 'Телевиз', 'Даатгал'],
      incomeTypes: ['Цалин', 'Хүү', 'Нэмэлт', 'Дивиденд', 'Тэтгэвэр'],
      ticketStatuses: ['Open', 'In Progress', 'Closed'],
    });
  }),
);
