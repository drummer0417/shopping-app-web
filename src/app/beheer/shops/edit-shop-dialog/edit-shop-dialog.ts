import { Component, Inject, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef, MatDialogContent, MatDialogActions, MatDialogModule } from '@angular/material/dialog';
import { DataService } from '../../../data/data.service';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Shop } from '../../../data/model';
import { ConfirmationDialog } from '../../../confirmation-dialog/confirmation-dialog';
import { MatFormField, MatError, MatLabel, MatInputModule } from '@angular/material/input';
import { MatIcon, MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatGridListModule } from '@angular/material/grid-list';
import { MatTooltip } from '@angular/material/tooltip';

@Component({
  selector: 'app-edit-shop-dialog',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogActions,
    MatDialogContent,
    MatDialogModule,
    MatError,
    MatFormField,
    MatFormFieldModule,
    MatGridListModule,
    MatIcon,
    MatIconModule,
    MatInputModule,
    MatLabel,
    MatTooltip,
  ],
  templateUrl: './edit-shop-dialog.html',
  styleUrl: './edit-shop-dialog.scss',
})
export class EditShopDialog {
  confirmationDialog = inject(MatDialog);
  dataService = inject(DataService);
  form: FormGroup;
  errorMessage: string | undefined = undefined;

  constructor(
    private fb: FormBuilder,
    public dialogRef: MatDialogRef<EditShopDialog>,
    @Inject(MAT_DIALOG_DATA) public data: { shop: Shop; title: string },
  ) {
    this.form = this.fb.group({
      id: [this.data.shop.id],
      name: [this.data.shop.name],
    });
  }

  onSave() {
    const shop: Shop = this.form.value;
    if (this.data.title.startsWith('Toevoegen') && this.dataService.shopExists(shop)) {
      this.errorMessage = 'Er bestaat al een winkel met deze naam. Kies andere naam.';
    } else {
      this.dialogRef.close({ action: 'save', shop: this.form.value });
    }
  }

  onCancel() {
    this.dialogRef.close({ action: 'cancel' });
  }

  onDelete() {
    const shop: Shop = this.form.value;
    if (this.dataService.isShopUsed(shop)) {
      this.errorMessage = 'Deze winkel wordt in een of meer producten gebruikt.';
    } else {
      this.confirm();
    }
  }

  confirm(): void {
    const dialogRef = this.confirmationDialog.open(ConfirmationDialog, {
      width: '350px',
      data: {
        title: 'Bevestig',
        message: 'Wil je "' + this.data.shop.name + '" verwijderen?',
      },
    });

    dialogRef.afterClosed().subscribe((bevestigd: boolean) => {
      if (bevestigd) {
        this.dialogRef.close({ action: 'delete', shop: this.form.value });
      } else {
        this.dialogRef.close({ action: 'cancel' });
      }
    });
  }
}
