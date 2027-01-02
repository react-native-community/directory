import CardLayout from './CardLayout';
import CardText from './CardText';

type Props = {
  title: string;
  description: string;
  background: string;
};

export default function PageCard({ title, description, background }: Props) {
  return (
    <CardLayout background={background}>
      <div style={{ display: 'flex', flexDirection: 'column', margin: 'auto 0' }}>
        <CardText title={title} description={description} />
      </div>
    </CardLayout>
  );
}
