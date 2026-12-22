export const generativeMarkdownFixture = `Two plans fit your team.

<Grid columns="2" gap="3">
  <Card title="Solo" description="One seat">
    **$9** a month

    - 5 projects
    - Email support
  </Card>
  <Card title="Team" description="Up to ten seats">
    **$24** a month

    - Unlimited projects
    - Chat support
  </Card>
</Grid>

<Alert title="Prices change on 1 March" variant="warning" />

How many seats do you need?

<NumberField label="Seats" min={1} max={10} value={{"@path": "/seats"}} />
`;
