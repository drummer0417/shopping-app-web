import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import {
  collection,
  collectionData,
  Firestore,
  doc,
  getDocs,
  addDoc,
  deleteDoc,
  updateDoc,
  Timestamp,
  setDoc,
  writeBatch,
} from '@angular/fire/firestore';
import { User } from '../auth/user.model';
import { Auth, authState, user } from '@angular/fire/auth';
import { Article, Category, OrderedArticle, Shop } from './model';
import { of, switchMap } from 'rxjs';
import { L } from '@angular/cdk/keycodes';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

const DESC = 1;
const ASC = -1;
@Injectable({
  providedIn: 'root',
})
export class DataService {
  private firestore = inject(Firestore);
  private auth = inject(Auth);

  private articles = signal<Article[]>([]);
  private categories = signal<Category[]>([]);
  private shops = signal<Shop[]>([]);
  private orderedArticles = signal<OrderedArticle[]>([]);
  private destroyRef = inject(DestroyRef);
  private destroyRef2 = inject(DestroyRef);
  private destroyRef3 = inject(DestroyRef);
  private destroyRef4 = inject(DestroyRef);
  private queryUser: string = '';

  sortSequence = signal<string>(localStorage.getItem('sortsequence') || 'LOCATIE');
  allArticles = this.articles.asReadonly();
  allCategories = this.categories.asReadonly();
  allShops = this.shops.asReadonly();
  articlesFetched = signal(false);
  categoriesFetched = signal(false);
  shopsFetched = signal(false);
  orderedArticlesFetched = signal(false);
  allDataFetched = signal<boolean>(false);
  totalAmountOrderd = signal<number>(0);

  constructor() {
    authState(this.auth)
      .pipe(
        switchMap((user) => {
          if (user) {
            // Gebruiker is ingelogd (of hersteld na F5)! Haal nu de data op.
            console.log('Gebruiker is ingelogd');
            return this.initData();
          } else {
            console.log('Niet ingelogd, reset de data');
            return of([]);
          }
        }),
        takeUntilDestroyed(this.destroyRef4),
      )
      .subscribe();
  }

  private async initData() {
    try {
      const userRef = collection(this.firestore, 'Users');
      const querySnapshot = await getDocs(userRef);
      querySnapshot.forEach((doc) => {
        const user = { ...(doc.data() as User), id: doc.id };
        if (user.firebaseUID === this.auth.currentUser?.uid) {
          this.queryUser = user.id;
          this.fetchArticles();
          this.fetchCategories();
          this.fetchShops();
          this.fetchOrderedArticles();
        }
      });
    } catch (error) {
      console.log('geen user');
      console.log(error);
    }
    return null;
  }

  private async fetchArticles(): Promise<void> {
    try {
      const articleRef = collection(this.firestore, 'Users', this.queryUser, 'Articles');
      const querySnapshot = await getDocs(articleRef);
      const articles: Article[] = [];

      querySnapshot.forEach((doc) => {
        const article = { ...(doc.data() as Article), id: doc.id };
        articles.push(article);
      });
      this.articles.set(this.sortArticles(articles));
      this.articlesFetched.set(true);
      this.allDataFetched.set(this.allCategories() && this.categoriesFetched() && this.shopsFetched() && this.categoriesFetched());
      this.articles().forEach((article) => {
        if (!article.category.id) {
          console.log(article);
        }
      });
      console.log('# articles: ' + this.articles().length);
    } catch (error) {
      console.error('Fout bij ophalen articles:', error);
    }
  }

  private fetchCategories(): void {
    user(this.auth)
      .pipe(
        switchMap((ingelogdeUser) => {
          if (!ingelogdeUser) {
            return of([]);
          }
          const categoryRef = collection(this.firestore, 'Users', this.queryUser, 'Categories');
          return collectionData(categoryRef, { idField: 'id' });
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((categories: any) => {
        this.categories.set(categories);
        this.categoriesFetched.set(true);
        this.allDataFetched.set(this.allCategories() && this.categoriesFetched() && this.shopsFetched() && this.categoriesFetched());
        console.log('# categories: ' + categories.length);
      });
  }

  private fetchShops(): void {
    user(this.auth)
      .pipe(
        switchMap((ingelogdeUser) => {
          if (!ingelogdeUser) {
            return of([]);
          }
          const shopRef = collection(this.firestore, 'Users', this.queryUser, 'Shops');
          return collectionData(shopRef, { idField: 'id' });
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((shops: any) => {
        // (collectionData(shopRef, { idField: 'id' }) as Observable<Shop[]>).subscribe((shops) => {
        this.shops.set(shops);
        this.shopsFetched.set(true);
        this.allDataFetched.set(this.allCategories() && this.categoriesFetched() && this.shopsFetched() && this.categoriesFetched());
      });
  }

  private fetchOrderedArticles(): void {
    user(this.auth)
      .pipe(
        switchMap((ingelogdeUser) => {
          if (!ingelogdeUser) {
            return of([]);
          }
          const orderedArticleRef = collection(this.firestore, 'Users', this.queryUser, 'OrderedArticles');
          return collectionData(orderedArticleRef, { idField: 'id' });
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((orderedArticles: any) => {
        this.orderedArticles.set(orderedArticles);
        this.orderedArticlesFetched.set(true);
        this.allDataFetched.set(this.allCategories() && this.categoriesFetched() && this.shopsFetched() && this.categoriesFetched());
      });
  }

  categoryExists(category: Category): boolean {
    var exists = false;
    this.categories().forEach((c) => {
      if (c.description.toUpperCase() === category.description.toUpperCase() || c.location === category.location) {
        exists = true;
      }
    });
    return exists;
  }

  isCategoryUsed(category: Category): boolean {
    var used = false;
    this.allArticles().forEach((article) => {
      if (article.category.id === category.id) {
        used = true;
      }
    });
    return used;
  }

  getCategoriesSortedByDescripton(): Category[] {
    return [...this.allCategories()].sort((a, b) => {
      if (a.description < b.description) return -1;
      if (a.description > b.description) return 1;
      return 0;
    });
  }

  getCategoriesSortedByLocation(): Category[] {
    return [...this.allCategories()].sort((a, b) => a.location - b.location);
  }

  shopExists(shop: Shop): boolean {
    var exists = false;
    this.shops().forEach((s) => {
      if (s.name.toUpperCase() === shop.name.toUpperCase()) {
        exists = true;
      }
    });
    return exists;
  }

  isShopUsed(shop: Shop): boolean {
    var used = false;
    console.log('shopId: ' + shop.id);

    this.allArticles().forEach((article) => {
      console.log('article.shopId: ' + article.shop.id);
      if (article.shop.id === shop.id) {
        used = true;
      }
    });
    console.log('used: ' + used);

    return used;
  }

  getShopsSorted(): Shop[] {
    return [...this.allShops()].sort((a, b) => {
      if (a.name < b.name) return -1;
      if (a.name > b.name) return 1;
      return 0;
    });
  }

  getAmountOrderd() {
    var totalAmount = 0;
    this.getOrderedArticles().forEach((article) => {
      totalAmount = totalAmount + article.ordered * article.price;
    });
    return totalAmount;
  }

  setSortSequence(sortSequence: 'LOCATIE' | 'CATEGORIE' | 'DATUM-ON' | 'DATUM-NO' | 'WINKEL-AZ' | 'WINKEL-ZA') {
    this.sortSequence.set(sortSequence);
    localStorage.setItem('sortsequence', sortSequence);
    const sorted = this.sortArticles(this.articles());
    this.articles.update((values) => sorted);
  }

  updateOrderedArticle(article: Article) {
    this.updateArticlesSignal(article);
    if (article.id && article.ordered === 0) {
      this.deleteOrderedArticle(article.id);
    } else {
      this.updateNumberOfOrderedArticls(article);
    }
  }

  private async updateNumberOfOrderedArticls(orderedArticle: Article) {
    const docRef = collection(this.firestore, 'Users/' + this.queryUser + '/OrderedArticles/');
    const result = setDoc(doc(docRef, orderedArticle.id), {
      numberOrdered: orderedArticle.ordered,
      picked: orderedArticle.picked,
    }).catch((error) => {
      console.log(error);
    });
  }

  async updatePickedOrderedArticle(article: Article) {
    const docRef = doc(this.firestore, 'Users/' + this.queryUser + '/OrderedArticles/' + article.id);
    await updateDoc(docRef, { picked: article.picked })
      // .then((result) => {})
      .catch((error) => {
        console.log(error);
      });
  }

  async deleteOrderedArticle(id?: string) {
    if (id) {
      const docRef = doc(this.firestore, 'Users/' + this.queryUser + '/OrderedArticles/' + id);
      try {
        await deleteDoc(docRef);
      } catch (error) {
        console.error('Fout bij het verwijderen van OrederedArticle: ', error);
      }
    }
  }

  getOrderedArticles(): Article[] {
    const all: Article[] = this.allArticles();
    const ordered: OrderedArticle[] = this.orderedArticles();

    const articleMap = new Map(all.map((article) => [article.id, article]));

    const orderedArticles = ordered
      .map((ordered) => {
        const article = articleMap.get(ordered.id);
        if (!article) return null;
        return {
          ...article,
          ordered: ordered.numberOrdered,
          picked: ordered.picked,
        };
      })
      .filter((article): article is Article => !!article);
    // sort
    return this.sortArticles(orderedArticles);
  }

  getAllArticlesWithNumberOrdered() {
    const all: Article[] = this.allArticles();
    const ordered: OrderedArticle[] = this.orderedArticles();

    const orderedMap = new Map(ordered.map((orderedArticle) => [orderedArticle.id, orderedArticle]));

    return all.map((all) => {
      const orderedArticle = orderedMap.get(all.id);
      if (!orderedArticle) {
        all.ordered = 0;
        return all;
      }
      return {
        ...all,
        ordered: orderedArticle.numberOrdered,
        picked: orderedArticle.picked,
      };
    });
  }

  async resetOrderedAndPickedArticles() {
    this.orderedArticles().forEach((orderedArticel: OrderedArticle) => {
      if (orderedArticel.picked && orderedArticel.id) {
        this.deleteOrderedArticle(orderedArticel.id);
      }
    });
  }

  async addArticle(newArticle: Article) {
    newArticle.description = this.toUppercase(newArticle.description);
    newArticle.brand = this.toUppercase(newArticle.brand);
    newArticle.uom = this.toUppercase(newArticle.uom);
    newArticle.dateModified = new Timestamp(new Date().getTime() / 1000, 0);
    newArticle.ordered = 0;
    newArticle.picked = false;
    delete newArticle.id;
    console.log('addArticle');
    console.log(newArticle);

    try {
      const colRef = collection(this.firestore, 'Users/' + this.queryUser + '/Articles/');
      const docRef = await addDoc(colRef, newArticle);
      newArticle.id = docRef.id;
      if (!this.articles().some((p) => p.id === newArticle.id)) {
        this.articles.update((values) => {
          return this.sortArticles([...values, newArticle]);
        });
      }
    } catch (error) {
      console.log(error);
    }
  }

  async updateArticle(updatedArticle: Article) {
    try {
      updatedArticle.description = this.toUppercase(updatedArticle.description);
      updatedArticle.brand = this.toUppercase(updatedArticle.brand);
      updatedArticle.uom = this.toUppercase(updatedArticle.uom);
      updatedArticle.dateModified = new Timestamp(new Date().getTime() / 1000, 0);

      const docRef = doc(this.firestore, 'Users/' + this.queryUser + '/Articles/' + updatedArticle.id);

      await updateDoc(docRef, {
        brand: updatedArticle.brand,
        category: updatedArticle.category,
        dateModified: updatedArticle.dateModified,
        description: updatedArticle.description,
        price: updatedArticle.price,
        shop: updatedArticle.shop,
        specialOffer: updatedArticle.specialOffer,
        uom: updatedArticle.uom,
        note: updatedArticle.note,
      });
      this.updateArticlesSignal(updatedArticle);
    } catch (error) {
      console.error('Error updating document: ', error);
    }
    return null;
  }

  async updateCategory(updatedCategory: Category) {
    try {
      updatedCategory.description = this.toUppercase(updatedCategory.description);
      updatedCategory.dateModified = new Timestamp(new Date().getTime() / 1000, 0);

      const articlesToUpdate: Article[] = [];
      this.allArticles().forEach((article: Article) => {
        if (article.category.id === updatedCategory.id) {
          article.category = updatedCategory;
          articlesToUpdate.push(article);
        }
      });
      this.updateCategoryAndArticles(articlesToUpdate, updatedCategory);
    } catch (error) {
      console.error('Error updating document: ', error);
    }
    return null;
  }

  async updateShop(updatedShop: Shop) {
    console.log('updateShop');

    try {
      updatedShop.name = this.toUppercase(updatedShop.name);
      updatedShop.dateModified = new Timestamp(new Date().getTime() / 1000, 0);

      // find all articles which use this shop
      const articlesToUpdate: Article[] = [];
      this.allArticles().forEach((article: Article) => {
        if (article.shop.id === updatedShop.id) {
          article.shop = updatedShop;
          articlesToUpdate.push(article);
        }
      });
      this.updateShopAndArticles(articlesToUpdate, updatedShop);
    } catch (error) {
      console.error('Error updating document: ', error);
    }
    return null;
  }

  private updateArticlesSignal(updatedArticle: Article) {
    this.articles.update((currentArticles) => {
      const updatedArticleList = currentArticles.map((article) => (article.id === updatedArticle.id ? updatedArticle : article));
      return this.sortArticles(updatedArticleList);
    });
  }

  async deleteArticle(id?: string) {
    const docRef = doc(this.firestore, 'Users/' + this.queryUser + '/Articles/' + id);

    try {
      await deleteDoc(docRef);
      this.articles.update((currentArticles) => currentArticles.filter((p) => p.id !== id));
      this.deleteOrderedArticle(id);
    } catch (error) {
      console.error('Fout bij het verwijderen van het document: ', error);
    }
  }

  async deleteCategory(id?: string) {
    const docRef = doc(this.firestore, 'Users/' + this.queryUser + '/Categories/' + id);
    try {
      await deleteDoc(docRef);
    } catch (error) {
      console.error('Fout bij het verwijderen van het document: ', error);
    }
  }

  async deleteShop(id?: string) {
    const docRef = doc(this.firestore, 'Users/' + this.queryUser + '/Shops/' + id);
    try {
      await deleteDoc(docRef);
    } catch (error) {
      console.error('Fout bij het verwijderen van het document: ', error);
    }
  }

  async addCategory(newCategory: Category) {
    newCategory.description = this.toUppercase(newCategory.description);
    newCategory.dateModified = new Timestamp(new Date().getTime() / 1000, 0);

    try {
      const colRef = collection(this.firestore, 'Users/' + this.queryUser + '/Categories/');
      const docRef = await addDoc(colRef, newCategory);
    } catch (error) {
      console.log(error);
    }
  }
  async addShop(newShop: Shop) {
    newShop.name = this.toUppercase(newShop.name);
    newShop.dateModified = new Timestamp(new Date().getTime() / 1000, 0);

    try {
      const colRef = collection(this.firestore, 'Users/' + this.queryUser + '/Shops/');
      const docRef = await addDoc(colRef, newShop);
      console.log('shop docRef: ' + docRef);
    } catch (error) {
      console.log(error);
    }
  }

  private toUppercase(value: string): string {
    value = value?.trim();
    if (!value || value.length === 0) {
      return '';
    }
    return value[0].toUpperCase() + value.slice(1);
  }

  private sortArticles(articles: Article[]): Article[] {
    switch (this.sortSequence()) {
      case 'LOCATIE': {
        const sorted = this.sortByLocatie(articles);
        return sorted;
      }
      case 'CATEGORIE': {
        return this.sortByCategorie(articles);
      }
      case 'DATUM-ON': {
        return this.sortByDate(articles, ASC);
      }
      case 'DATUM-NO': {
        return this.sortByDate(articles, DESC);
      }
      case 'WINKEL-AZ': {
        return this.sortByWinkel(articles, ASC);
      }
      case 'WINKEL-ZA': {
        return this.sortByWinkel(articles, DESC);
      }
      default: {
        console.log('ignore');
        return articles;
      }
    }
  }

  private sortByLocatie(articles: Article[]): Article[] {
    const sorted = articles.sort((a, b) => {
      const locA = a.category.location;
      const locB = b.category.location;

      if (locA !== locB) {
        if (locA === null) return 1;
        if (locB === null) return -1;
        return locA - locB;
      }

      const descA = (a.description || '').toUpperCase();
      const descB = (b.description || '').toUpperCase();

      if (descA < descB) return -1;
      if (descA > descB) return 1;

      return 0;
    });
    return sorted;
  }
  private sortByCategorie(articles: Article[]): Article[] {
    console.log('sortByCategorie');

    const sorted = articles.sort((a, b) => {
      if (a.category?.description === null) return 1;
      if (b.category?.description === null) return -1;

      if (a.category.description !== b.category.description) {
        if (a.category.description < b.category.description) return -1;
        if (a.category.description > b.category.description) return 1;
      }
      return 0;
    });
    return sorted;
  }

  private sortByDate(articles: Article[], order: 1 | -1): Article[] {
    const sorted = articles.sort((a, b) => {
      if (a.dateModified === null) return 1 * order;
      if (b.dateModified === null) return -1 * order;

      if (a.dateModified.toMillis() !== b.dateModified.toMillis()) {
        if (a.dateModified < b.dateModified) return 1 * order;
        if (a.dateModified > b.dateModified) return -1 * order;
      }
      if (a.description < b.description) return 1;
      if (a.description > b.description) return -1;

      return 0;
    });
    return sorted;
  }

  private sortByWinkel(articles: Article[], order: 1 | -1): Article[] {
    const sorted = articles.sort((a, b) => {
      if (a.shop?.name === null) return 1 * order;
      if (b.shop?.name === null) return -1 * order;

      if (a.shop.name !== b.shop.name) {
        if (a.shop.name < b.shop.name) return 1 * order;
        if (a.shop.name > b.shop.name) return -1 * order;
      }
      if (a.description < b.description) return -1;
      if (a.description > b.description) return 1;

      return 0;
    });
    return sorted;
  }

  private async updateCategoryAndArticles(articlesToUpdate: Article[], updatedCategory: Category) {
    console.log(articlesToUpdate.length);
    const CHUNK_SIZE: number = 500;
    const firestore = this.firestore;

    // 1. Eerste batch: 1 category + eerste CHUNK_SIZE - 1 articles
    const firstBatch = writeBatch(firestore);
    const categoryRef = doc(firestore, 'Users/' + this.queryUser + '/Categories/' + updatedCategory.id);
    firstBatch.update(categoryRef, {
      description: updatedCategory.description,
      dateModified: updatedCategory.dateModified,
      location: updatedCategory.location,
    });

    const firstChunk = articlesToUpdate.slice(0, CHUNK_SIZE - 1);
    firstChunk.forEach((article: Article) => {
      const articleRef = doc(firestore, 'Users/' + this.queryUser + '/Articles/' + article.id);
      firstBatch.update(articleRef, {
        category: article.category,
      });
    });
    await firstBatch.commit();
    console.log('aantal updates first batch: ' + firstChunk.length);

    // 2. Vervolg-batches: de rest van de categorieën in blokken van 500
    const remainingArticles = articlesToUpdate.slice(CHUNK_SIZE - 1);
    for (let i = 0; i < remainingArticles.length; i += CHUNK_SIZE) {
      const nextChunk = remainingArticles.slice(i, i + CHUNK_SIZE);
      const nextBatch = writeBatch(firestore);

      nextChunk.forEach((article: Article) => {
        const articleRef = doc(firestore, 'Users/' + this.queryUser + '/Articles/' + article.id);
        nextBatch.update(articleRef, {
          category: article.category,
        });
      });
      await nextBatch.commit();
      console.log('aantal updates next batch(s): ' + nextChunk.length);
    }
    this.articles.set(this.sortArticles(this.articles()));
  }

  private async updateShopAndArticles(articlesToUpdate: Article[], updatedShop: Shop) {
    console.log(articlesToUpdate.length);
    const CHUNK_SIZE: number = 2;
    const firestore = this.firestore;

    // 1. Eerste batch: 1 shop + eerste CHUNK_SIZE - 1 articles
    const firstBatch = writeBatch(firestore);
    const shopRef = doc(firestore, 'Users/' + this.queryUser + '/Shops/' + updatedShop.id);
    firstBatch.update(shopRef, {
      name: updatedShop.name,
      dateModified: updatedShop.dateModified,
    });

    const firstChunk = articlesToUpdate.slice(0, CHUNK_SIZE - 1);
    firstChunk.forEach((article: Article) => {
      const articleRef = doc(firestore, 'Users/' + this.queryUser + '/Articles/' + article.id);
      firstBatch.update(articleRef, {
        shop: article.shop,
      });
    });
    await firstBatch.commit();
    console.log('aantal updates first batch: ' + firstChunk.length);

    // 2. Vervolg-batches: de rest van de shops in blokken van 500
    const remainingArticles = articlesToUpdate.slice(CHUNK_SIZE - 1);
    for (let i = 0; i < remainingArticles.length; i += CHUNK_SIZE) {
      const nextChunk = remainingArticles.slice(i, i + CHUNK_SIZE);
      const nextBatch = writeBatch(firestore);

      nextChunk.forEach((article: Article) => {
        const articleRef = doc(firestore, 'Users/' + this.queryUser + '/Articles/' + article.id);
        nextBatch.update(articleRef, {
          shop: article.shop,
        });
      });
      await nextBatch.commit();
      console.log('aantal updates next batch(s): ' + nextChunk.length);
    }
    this.articles.set(this.sortArticles(this.articles()));
  }
}
