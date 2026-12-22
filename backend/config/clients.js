const clients = new Map([
    [
        "app1",
        {
            clientId: "app1",
            clientSecret: "app1-demo-secret",
            name: "HR Portal",
            redirectUri: "http://localhost:3001/callback"
        }
    ],

    [
        "app2",
        {
            clientId: "app2",
            clientSecret: "app2-demo-secret",
            name: "CRM App",
            redirectUri: "http://localhost:3002/callback"
        }
    ],

    [
        "app3",
        {
            clientId: "app3",
            clientSecret: "app3-demo-secret",
            name: "Billing Portal",
            redirectUri: "http://localhost:3003/callback"
        }
    ],

    [
        "app4",
        {
            clientId: "app4",
            clientSecret: "app4-demo-secret",
            name: "Admin Console",
            redirectUri: "http://localhost:3004/callback"
        }
    ]
]);

module.exports = clients;