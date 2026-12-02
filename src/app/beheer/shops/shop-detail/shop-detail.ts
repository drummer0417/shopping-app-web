import { Component, inject, Input } from '@angular/core';
import { Shop } from '../../../data/model';
import { MatDialog, MatDialogConfig } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { DataService } from '../../../data/data.service';
import { EditShopDialog } from '../edit-shop-dialog/edit-shop-dialog';

@Component({
  selector: 'app-shop-detail',
  imports: [],
  templateUrl: './shop-detail.html',
  styleUrl: './shop-detail.scss',
})
export class ShopDetail {
  @Input() shop?: Shop;
  private dialog = inject(MatDialog);
  private snackBar = inject(MatSnackBar);
  private dataService = inject(DataService);

  updateShop() {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.disableClose = true;
    dialogConfig.maxWidth = '800px';
    dialogConfig.width = '90vw';
    dialogConfig.data = {
      shop: this.shop,
      title: 'Wijzigen winkel',
    };
    dialogConfig.autoFocus = true;
    const dialogRef = this.dialog.open(EditShopDialog, dialogConfig);
    dialogRef.afterClosed().subscribe((result: { action: string; shop: Shop }) => {
      if (result.action === 'save') {
        this.dataService.updateShop(result.shop);
        this.snackBar.open('Winkel "' + result.shop.name + '" gewijzigd', '', {
          duration: 5000,
          panelClass: ['confirm-snackbar'],
        });
      } else if (result.action === 'delete') {
        this.dataService.deleteShop(result.shop.id);
        this.snackBar.open('Winkel "' + result.shop.name + "'" + ' verwijderd', '', {
          duration: 5000,
          panelClass: ['confirm-snackbar'],
        });
      }
    });
  }
}
