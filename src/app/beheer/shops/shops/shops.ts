import { Component, computed, inject } from '@angular/core';
import { DataService } from '../../../data/data.service';
import { MatDialog, MatDialogConfig } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Category, Shop } from '../../../data/model';
import { MatIconModule } from '@angular/material/icon';
import { ShopDetail } from '../shop-detail/shop-detail';
import { EditShopDialog } from '../edit-shop-dialog/edit-shop-dialog';

@Component({
  selector: 'app-shops',
  imports: [MatIconModule, ShopDetail],
  templateUrl: './shops.html',
  styleUrl: './shops.scss',
})
export class Shops {
  dataservice = inject(DataService);
  allShops = computed(() => this.dataservice.getShopsSorted());
  private dialog = inject(MatDialog);
  private snackBar = inject(MatSnackBar);

  addShop() {
    console.log('addShop');

    const dialogConfig = new MatDialogConfig();
    dialogConfig.disableClose = true;
    dialogConfig.maxWidth = '800px';
    dialogConfig.width = '90vw';
    dialogConfig.data = {
      shop: {},
      title: 'Toevoegen winkel',
    };
    dialogConfig.autoFocus = true;
    const dialogRef = this.dialog.open(EditShopDialog, dialogConfig);

    dialogRef.afterClosed().subscribe((result: { action: string; shop: Shop }) => {
      if (result.action === 'save') {
        this.dataservice.addShop(result.shop);
        this.snackBar.open('winkel "' + result.shop.name + '" toegevoegd', '', {
          duration: 5000,
          panelClass: ['confirm-snackbar'],
        });
      }
    });
  }
}
