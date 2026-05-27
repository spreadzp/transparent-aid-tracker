export class DeploymentInfoDto {
  network!: string;
  chainId!: string;
  deployer!: string;
  contracts!: {
    campaignFactory: {
      proxy: string;
      implementation: string;
    };
    nftVoucher: {
      proxy: string;
      implementation: string;
    };
  };
  deploymentTime!: string;
}
