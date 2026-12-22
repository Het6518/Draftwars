import 'dotenv/config';
import {PrismaClient} from '@prisma/client';
import {categories} from '../src/services/catalog.js';
const db=new PrismaClient();
try {
 for(const {cards,...c} of categories){
  const rows=cards.map(({wikipediaTitle,imageCredit,imageSource,categoryId,...card})=>({...card,imageUrl:card.imageUrl||''}));
  await db.draftCategory.upsert({where:{id:c.id},create:{...c,imageUrl:c.imageUrl||'',cards:{create:rows}},update:{...c,imageUrl:c.imageUrl||'',cards:{deleteMany:{},create:rows}}});
 }
 console.log('Database seeded:',JSON.stringify({categories:await db.draftCategory.count(),cards:await db.draftCard.count()}));
} finally {await db.$disconnect();}
