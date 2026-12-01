export interface CommerceBadgesResponse {
  products: {
    productId: string;
    badgePlacements: {
      placementId: string;
      badges: {
        text: string;
        backgroundColor: string;
        textColor: string;
        iconUrl: string | null;
      }[];
    }[];
  }[];
}

export const baseResponse: CommerceBadgesResponse = {
  products: [
    {
      productId: 'SP00021_00001',
      badgePlacements: [
        {
          placementId: 'badge-placement-id',
          badges: [
            {
              text: 'Best seller',
              backgroundColor: '#333357',
              textColor: '#FFFFFF',
              iconUrl: null,
            },
          ],
        },
      ],
    },
  ],
};
